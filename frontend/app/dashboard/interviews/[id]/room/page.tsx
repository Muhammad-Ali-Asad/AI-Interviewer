"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ChevronDown,
  Loader2,
  Mic,
  MicOff,
  PhoneOff,
  RefreshCw,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { interviewApi, livekitApi } from "@/services/api";
import type { Interview, TranscriptMessage } from "@/types";
import { Room, RoomEvent } from "livekit-client";
import { cn } from "@/lib/utils";

type ConnectionState = "disconnected" | "connecting" | "connected";
type AgentState = "initializing" | "listening" | "speaking" | "thinking";

export default function InterviewRoomPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [interview, setInterview] = useState<Interview | null>(null);
  const [connectionState, setConnectionState] = useState<ConnectionState>("disconnected");
  const [agentState, setAgentState] = useState<AgentState>("initializing");
  const [micEnabled, setMicEnabled] = useState(true);
  const [transcript, setTranscript] = useState<TranscriptMessage[]>([]);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState("");
  const [ending, setEnding] = useState(false);
  const [autoScroll, setAutoScroll] = useState(true);

  const transcriptRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const roomRef = useRef<Room | null>(null);

  useEffect(() => {
    let mounted = true;

    async function loadAndConnect() {
      setConnectionState("connecting");
      setError("");
      try {
        const interviewData = await interviewApi.get(params.id);
        if (!mounted) return;
        setInterview(interviewData);

        if (!interviewData.livekit_room) {
          await interviewApi.start(params.id);
        }

        const tokenResult = await livekitApi.token(params.id);
        if (!mounted) return;

        if (!tokenResult.configured || !tokenResult.token) {
          setError(
            "LiveKit voice server is not configured. Real-time audio requires LIVEKIT_URL and API keys.",
          );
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
          setError("Could not establish audio connection. Check microphone permissions.");
          setConnectionState("disconnected");
        }
      }
    }

    loadAndConnect();

    return () => {
      mounted = false;
      if (timerRef.current) clearInterval(timerRef.current);
      if (roomRef.current) {
        roomRef.current.disconnect();
      }
    };
  }, [params.id]);

  // Poll transcript during live session
  useEffect(() => {
    if (connectionState !== "connected") return;
    const poll = setInterval(async () => {
      try {
        const msgs = await interviewApi.transcript(params.id);
        setTranscript(msgs);
      } catch {
        /* ignore polling errors */
      }
    }, 2000);
    return () => clearInterval(poll);
  }, [params.id, connectionState]);

  // Auto-scroll transcript
  useEffect(() => {
    if (autoScroll && transcriptRef.current) {
      transcriptRef.current.scrollTop = transcriptRef.current.scrollHeight;
    }
  }, [transcript, autoScroll]);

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

  async function handleEndInterview() {
    if (ending) return;
    setEnding(true);
    if (timerRef.current) clearInterval(timerRef.current);
    if (roomRef.current) {
      roomRef.current.disconnect();
    }
    try {
      await interviewApi.complete(params.id);
    } catch {
      /* navigate to report anyway */
    }
    router.push(`/dashboard/interviews/${params.id}/report`);
  }

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
  };

  const agentStateConfig: Record<
    AgentState,
    { label: string; ringColor: string; pulse: boolean; glow: string }
  > = {
    initializing: {
      label: "Initializing voice agent…",
      ringColor: "border-muted-foreground/30",
      pulse: true,
      glow: "bg-muted/20",
    },
    listening: {
      label: "Listening to you…",
      ringColor: "border-emerald-500/50",
      pulse: true,
      glow: "bg-emerald-500/10 shadow-emerald-500/20",
    },
    speaking: {
      label: "AI Interviewer speaking…",
      ringColor: "border-primary",
      pulse: true,
      glow: "bg-primary/15 shadow-primary/30",
    },
    thinking: {
      label: "Analyzing answer…",
      ringColor: "border-amber-500/50",
      pulse: true,
      glow: "bg-amber-500/10 shadow-amber-500/20",
    },
  };

  const currentAgent = agentStateConfig[agentState];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Top Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/80 bg-card p-4 shadow-xs">
        <div className="flex items-center gap-3">
          <Link
            href={`/dashboard/interviews/${params.id}`}
            className="flex size-8 items-center justify-center rounded-lg border border-border hover:bg-accent transition-colors"
            title="Back to lobby"
          >
            <ArrowLeft className="size-4 text-muted-foreground" />
          </Link>
          <div>
            <h1 className="text-base font-bold text-foreground leading-none">
              {interview?.target_role ?? "Live Voice Interview"}
            </h1>
            <p className="text-xs text-muted-foreground mt-1 capitalize">
              {interview?.interview_type?.replace("_", " ") ?? "Technical"} · {interview?.experience_level ?? "Mid"} Level
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Live timer badge */}
          <div className="flex items-center gap-2 rounded-full border border-border bg-secondary/60 px-3 py-1 text-xs font-medium tabular-nums">
            <span className="size-2 rounded-full bg-destructive animate-pulse" />
            <span className="font-semibold">{formatTime(elapsed)}</span>
          </div>

          {/* Connection state badge */}
          <Badge
            variant={connectionState === "connected" ? "default" : "secondary"}
            className={cn(
              "capitalize text-xs font-normal gap-1.5",
              connectionState === "connected" && "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
              connectionState === "connecting" && "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30",
              connectionState === "disconnected" && "bg-destructive/15 text-destructive border-destructive/30",
            )}
          >
            {connectionState === "connecting" ? (
              <>
                <Loader2 className="size-3 animate-spin" />
                Connecting…
              </>
            ) : connectionState === "connected" ? (
              "Connected"
            ) : (
              "Disconnected"
            )}
          </Badge>
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          <div className="flex items-center gap-2">
            <AlertCircle className="size-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.location.reload()}
            className="border-destructive/30 hover:bg-destructive/20 text-xs shrink-0"
          >
            <RefreshCw className="mr-1.5 size-3" />
            Retry
          </Button>
        </div>
      )}

      {/* Main room view grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left column: AI Voice Avatar & Waveform visualizer */}
        <Card className="lg:col-span-5 flex flex-col justify-between overflow-hidden border-border/80">
          <CardHeader className="pb-2 text-center">
            <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
              AI Interviewer
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center py-10 space-y-6">
            {/* Visualizer Orb */}
            <div className="relative flex items-center justify-center">
              {/* Outer pulsating aura */}
              <div
                className={cn(
                  "absolute size-44 rounded-full transition-all duration-700 blur-xl opacity-60",
                  currentAgent.glow,
                  agentState === "speaking" && "scale-110",
                )}
              />

              {/* Inner ring */}
              <div
                className={cn(
                  "relative flex size-32 items-center justify-center rounded-full border-2 bg-card shadow-lg transition-all duration-300",
                  currentAgent.ringColor,
                  agentState === "speaking" && "ring-4 ring-primary/20",
                )}
              >
                {/* Audio wave bars / icon */}
                <div className="flex items-center gap-1">
                  {[0.4, 0.8, 1, 0.6, 0.3].map((height, i) => (
                    <span
                      key={i}
                      className={cn(
                        "w-1 rounded-full transition-all duration-300",
                        agentState === "speaking"
                          ? "bg-primary animate-pulse"
                          : agentState === "listening"
                          ? "bg-emerald-500"
                          : "bg-muted-foreground/40",
                      )}
                      style={{
                        height:
                          agentState === "speaking"
                            ? `${Math.max(8, height * 32)}px`
                            : "8px",
                        animationDelay: `${i * 120}ms`,
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Agent state status pill */}
            <div className="text-center space-y-1">
              <p className="text-sm font-medium text-foreground">{currentAgent.label}</p>
              <p className="text-xs text-muted-foreground">
                {micEnabled ? "Your microphone is active" : "Microphone muted"}
              </p>
            </div>
          </CardContent>

          {/* Quick tips footer */}
          <div className="border-t border-border/60 bg-muted/30 p-3.5 text-center text-xs text-muted-foreground">
            💡 <span className="font-medium text-foreground">Tip:</span> Speak naturally and give structured answers using the STAR method.
          </div>
        </Card>

        {/* Right column: Conversational transcript stream */}
        <Card className="lg:col-span-7 flex flex-col h-[460px] border-border/80">
          <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-border/60">
            <div>
              <CardTitle className="text-base font-semibold">Live Transcript</CardTitle>
              <CardDescription className="text-xs">
                Real-time speech-to-text transcription
              </CardDescription>
            </div>
            <button
              type="button"
              onClick={() => setAutoScroll(!autoScroll)}
              className={cn(
                "text-xs px-2 py-1 rounded-md border transition-colors",
                autoScroll
                  ? "border-primary/30 bg-primary/10 text-primary font-medium"
                  : "border-border text-muted-foreground",
              )}
            >
              Auto-scroll {autoScroll ? "ON" : "OFF"}
            </button>
          </CardHeader>
          <CardContent className="flex-1 p-0 overflow-hidden">
            <div
              ref={transcriptRef}
              className="h-full space-y-3 p-4 overflow-y-auto text-sm scroll-smooth"
            >
              {transcript.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center p-6 space-y-2 text-muted-foreground">
                  <Sparkles className="size-6 text-primary/60" />
                  <p className="text-sm font-medium">Listening for conversation…</p>
                  <p className="text-xs max-w-xs">
                    Transcripts from both the AI interviewer and your microphone will appear here in real-time.
                  </p>
                </div>
              ) : (
                transcript.map((msg) => {
                  const isAi = msg.speaker === "ai";
                  return (
                    <div
                      key={msg.id}
                      className={cn("flex flex-col gap-1", isAi ? "items-start" : "items-end")}
                    >
                      <span className="text-[11px] font-medium text-muted-foreground px-1">
                        {isAi ? "AI Interviewer" : "You"}
                      </span>
                      <div
                        className={cn(
                          "max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-2xs",
                          isAi
                            ? "bg-card border border-border/80 text-foreground rounded-tl-xs"
                            : "bg-primary text-primary-foreground rounded-tr-xs",
                        )}
                      >
                        {msg.text}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bottom Floating Control Bar */}
      <div className="sticky bottom-6 z-20 flex items-center justify-between rounded-2xl border border-border/80 bg-card/95 p-3.5 shadow-lg backdrop-blur-md">
        <div className="flex items-center gap-2">
          {/* Mic Mute / Unmute */}
          <Button
            variant={micEnabled ? "outline" : "destructive"}
            size="sm"
            onClick={toggleMic}
            disabled={connectionState !== "connected"}
            className="gap-2 font-medium"
          >
            {micEnabled ? (
              <>
                <Mic className="size-4 text-emerald-500" />
                Mute mic
              </>
            ) : (
              <>
                <MicOff className="size-4" />
                Unmute mic
              </>
            )}
          </Button>
        </div>

        {/* End interview action */}
        <div className="flex items-center gap-2">
          <Button
            variant="destructive"
            size="sm"
            onClick={handleEndInterview}
            disabled={ending}
            className="gap-2 shadow-xs shadow-destructive/20 font-semibold"
          >
            {ending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Generating report…
              </>
            ) : (
              <>
                <PhoneOff className="size-4" />
                End & view evaluation
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
