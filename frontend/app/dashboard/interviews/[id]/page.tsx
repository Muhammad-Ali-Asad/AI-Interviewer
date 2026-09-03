"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  Clock,
  Headphones,
  Layers,
  Loader2,
  Mic,
  Play,
  ShieldCheck,
  Sparkles,
  Volume2,
} from "lucide-react";
import { interviewApi } from "@/services/api";
import type { Interview, InterviewPlan } from "@/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function InterviewLobbyPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [interview, setInterview] = useState<Interview | null>(null);
  const [plan, setPlan] = useState<InterviewPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadData() {
      try {
        const item = await interviewApi.get(params.id);
        setInterview(item);
        try {
          const p = await interviewApi.prepare(params.id);
          setPlan(p);
        } catch {
          setPlan(null);
        }
      } catch {
        setError("Interview session not found or could not be loaded.");
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [params.id]);

  async function handleStart() {
    setStarting(true);
    try {
      await interviewApi.start(params.id);
      router.push(`/dashboard/interviews/${params.id}/room`);
    } catch {
      router.push(`/dashboard/interviews/${params.id}/room`);
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 space-y-3">
        <Loader2 className="size-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Preparing interview environment…</p>
      </div>
    );
  }

  if (error || !interview) {
    return (
      <div className="mx-auto max-w-xl py-12 text-center space-y-4">
        <p className="text-sm font-semibold text-destructive">{error || "Interview not found"}</p>
        <Link href="/dashboard/interviews">
          <Button variant="outline" size="sm">
            <ArrowLeft className="mr-2 size-4" />
            Back to interviews
          </Button>
        </Link>
      </div>
    );
  }

  const durationMin = plan?.estimated_duration ?? interview.configuration?.duration_minutes ?? 30;
  const numQuestions = interview.configuration?.num_questions ?? 10;
  const topics = plan?.topics ?? [];

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      {/* Back button & Breadcrumb */}
      <div>
        <Link
          href="/dashboard/interviews"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors mb-3"
        >
          <ArrowLeft className="size-3.5" />
          Back to interview history
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Interview Lobby</h1>
              <Badge variant="secondary" className="capitalize text-xs">
                {interview.status.replace("_", " ")}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Review your customized session agenda and audio setup before joining.
            </p>
          </div>
        </div>
      </div>

      {/* Target role banner card */}
      <Card className="border-primary/20 bg-linear-to-br from-primary/5 via-card to-card overflow-hidden relative">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
                <Briefcase className="size-4" />
              </span>
              <div>
                <CardTitle className="text-lg font-semibold">{interview.target_role}</CardTitle>
                <CardDescription className="capitalize">
                  {interview.experience_level} Level · {interview.interview_type.replace("_", " ")} Interview
                </CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1 rounded-md bg-secondary/80 px-2.5 py-1 font-medium text-foreground">
                <Clock className="size-3.5 text-primary" />
                ~{durationMin} min
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-secondary/80 px-2.5 py-1 font-medium text-foreground">
                <Sparkles className="size-3.5 text-primary" />
                {numQuestions} questions
              </span>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 pt-2">
          {topics.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Planned Topic Focus
              </p>
              <div className="flex flex-wrap gap-1.5">
                {topics.map((topic) => (
                  <Badge
                    key={topic}
                    variant="outline"
                    className="bg-card/80 border-primary/20 text-xs font-normal py-1 px-2.5"
                  >
                    {topic}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Readiness / Audio Check Checklist */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Mic className="size-4 text-primary" />
              <CardTitle className="text-sm font-semibold">Audio & Environment</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs text-muted-foreground">
            <div className="flex items-start gap-2">
              <CheckCircle2 className="size-4 text-emerald-500 shrink-0 mt-0.5" />
              <span>Microphone permissions will be requested upon entering room</span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="size-4 text-emerald-500 shrink-0 mt-0.5" />
              <span>We recommend wearing headphones for optimal echo cancellation</span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="size-4 text-emerald-500 shrink-0 mt-0.5" />
              <span>Find a quiet room with minimal background noise</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-primary" />
              <CardTitle className="text-sm font-semibold">Interview Format</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs text-muted-foreground">
            <div className="flex items-start gap-2">
              <CheckCircle2 className="size-4 text-emerald-500 shrink-0 mt-0.5" />
              <span>Real-time conversational voice interaction with AI interviewer</span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="size-4 text-emerald-500 shrink-0 mt-0.5" />
              <span>Questions adapt dynamically based on your answers and depth</span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="size-4 text-emerald-500 shrink-0 mt-0.5" />
              <span>Detailed scorecard & analysis generated immediately upon completion</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Start button CTA */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-xl border border-border/80 bg-card p-5">
        <div className="space-y-0.5 text-center sm:text-left">
          <p className="text-sm font-semibold">Ready to begin your session?</p>
          <p className="text-xs text-muted-foreground">
            The AI interviewer will introduce themselves and ask the first question.
          </p>
        </div>
        <Button
          size="lg"
          onClick={handleStart}
          disabled={starting}
          className="w-full sm:w-auto gap-2 shadow-md shadow-primary/25 font-semibold px-6"
        >
          {starting ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Connecting room…
            </>
          ) : (
            <>
              <Play className="size-4 fill-current" />
              Enter interview room
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
