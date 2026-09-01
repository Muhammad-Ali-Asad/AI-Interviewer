"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { Mic, MicOff, PhoneOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { interviewApi, livekitApi } from "@/services/api";
import type { TranscriptMessage } from "@/types";
import { Room, RoomEvent } from "livekit-client";

type ConnectionState = "disconnected" | "connecting" | "connected";
type AgentState = "initializing" | "listening" | "speaking" | "thinking";

export default function InterviewRoomPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [connectionState, setConnectionState] = useState<ConnectionState>("disconnected");
  const [agentState, setAgentState] = useState<AgentState>("initializing");
  const [micEnabled, setMicEnabled] = useState(true);
  const [transcript, setTranscript] = useState<TranscriptMessage[]>([]);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState("");
  const transcriptRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const roomRef = useRef<Room | null>(null);

  useEffect(() => {
    let mounted = true;

    async function connect() {
      setConnectionState("connecting");
      setError("");
      try {
        const interview = await interviewApi.get(params.id);
        if (!mounted) return;

        if (!interview.livekit_room) {
          await interviewApi.start(params.id);
        }

        const tokenResult = await livekitApi.token(params.id);
        if (!mounted) return;

        if (!tokenResult.configured || !tokenResult.token) {
          setError(tokenResult.message || "LiveKit is not configured on the server.");
          setConnectionState("disconnected");
          return;
        }

        const lkRoom = new Room();
        roomRef.current = lkRoom;

        lkRoom.on(RoomEvent.TrackSubscribed, (track) => {
          if (track.kind === "audio") {
            const element = track.attach();
            document.body.appendChild(element);
          }
        });

        lkRoom.on(RoomEvent.TrackUnsubscribed, (track) => {
          track.detach();
        });

        lkRoom.on(RoomEvent.ActiveSpeakersChanged, (speakers) => {
          const isRemoteSpeaking = speakers.some((s) => !s.isLocal);
          setAgentState(isRemoteSpeaking ? "speaking" : "listening");
        });

        await lkRoom.connect(tokenResult.url, tokenResult.token);
        await lkRoom.localParticipant.setMicrophoneEnabled(true);

        if (!mounted) {
          lkRoom.disconnect();
          return;
        }

        setConnectionState("connected");
        setAgentState("listening");

        timerRef.current = setInterval(() => {
          if (mounted) setElapsed((prev) => prev + 1);
        }, 1000);
      } catch (err) {
        console.error("LiveKit connection error:", err);
        if (mounted) {
          setError("Failed to establish audio connection to AI interviewer.");
          setConnectionState("disconnected");
        }
      }
    }

    connect();
    return () => {
      mounted = false;
      if (timerRef.current) clearInterval(timerRef.current);
      if (roomRef.current) {
        roomRef.current.disconnect();
      }
    };
  }, [params.id]);

  useEffect(() => {
    if (connectionState !== "connected") return;
    const poll = setInterval(async () => {
      try {
        const msgs = await interviewApi.transcript(params.id);
        setTranscript(msgs);
      } catch {
        /* ignore */
      }
    }, 2000);
    return () => clearInterval(poll);
  }, [params.id, connectionState]);

  useEffect(() => {
    if (transcriptRef.current) {
      transcriptRef.current.scrollTop = transcriptRef.current.scrollHeight;
    }
  }, [transcript]);

  const toggleMic = useCallback(async () => {
    const lkRoom = roomRef.current;
    if (!lkRoom) return;
    const nextState = !micEnabled;
    try {
      await lkRoom.localParticipant.setMicrophoneEnabled(nextState);
      setMicEnabled(nextState);
    } catch (err) {
      console.error("Error toggling mic:", err);
    }
  }, [micEnabled]);

  async function endInterview() {
    if (timerRef.current) clearInterval(timerRef.current);
    if (roomRef.current) {
      roomRef.current.disconnect();
    }
    try {
      await interviewApi.complete(params.id);
    } catch {
      /* proceed anyway */
    }
    router.push(`/dashboard/interviews/${params.id}/report`);
  }

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, "0")}`;
  };

  const agentStateLabel: Record<AgentState, string> = {
    initializing: "Initializing...",
    listening: "Listening...",
    speaking: "Speaking...",
    thinking: "Thinking...",
  };

  const agentStateColor: Record<AgentState, string> = {
    initializing: "bg-muted",
    listening: "bg-emerald-500",
    speaking: "bg-blue-500",
    thinking: "bg-amber-500",
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">AI Interviewer</h1>
        <div className="flex items-center gap-3">
          <Badge variant={connectionState === "connected" ? "default" : "destructive"}>
            {connectionState === "connected" ? "Connected" : connectionState === "connecting" ? "Connecting..." : "Disconnected"}
          </Badge>
          <span className="font-mono text-sm text-muted-foreground">{formatTime(elapsed)}</span>
        </div>
      </div>

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="min-h-72">
          <CardHeader>
            <CardTitle>AI Interviewer</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center gap-4">
            <div className="flex h-24 w-24 items-center justify-center rounded-full bg-muted">
              <div className={`h-4 w-4 rounded-full ${agentStateColor[agentState]} ${agentState === "speaking" ? "animate-pulse" : ""}`} />
            </div>
            <p className="text-sm text-muted-foreground">{agentStateLabel[agentState]}</p>
            {connectionState === "disconnected" && (
              <Button onClick={() => window.location.reload()} variant="outline" size="sm">
                Reconnect
              </Button>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Interview Info</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p><span className="text-muted-foreground">Status:</span> {agentStateLabel[agentState]}</p>
            <p><span className="text-muted-foreground">Connection:</span> {connectionState}</p>
            <p><span className="text-muted-foreground">Microphone:</span> {micEnabled ? "On" : "Off"}</p>
            <p><span className="text-muted-foreground">Time elapsed:</span> {formatTime(elapsed)}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Live Transcript</CardTitle>
        </CardHeader>
        <CardContent>
          <div ref={transcriptRef} className="max-h-64 space-y-2 overflow-y-auto text-sm">
            {transcript.length === 0 && (
              <p className="text-muted-foreground">Transcript messages will appear here during the voice interview.</p>
            )}
            {transcript.map((msg) => (
              <div key={msg.id} className={msg.speaker === "ai" ? "text-blue-600 dark:text-blue-400" : "text-emerald-600 dark:text-emerald-400"}>
                <span className="font-medium">{msg.speaker === "ai" ? "AI" : "You"}:</span>{" "}
                {msg.text}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="flex gap-3">
        <Button variant="outline" onClick={toggleMic} disabled={connectionState !== "connected"}>
          {micEnabled ? <Mic className="mr-2 h-4 w-4" /> : <MicOff className="mr-2 h-4 w-4" />}
          {micEnabled ? "Mute" : "Unmute"}
        </Button>
        <Button variant="destructive" onClick={endInterview}>
          <PhoneOff className="mr-2 h-4 w-4" />
          End Interview
        </Button>
      </div>
    </div>
  );
}
