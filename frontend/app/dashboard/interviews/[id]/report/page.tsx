"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Clock,
  Download,
  Flame,
  HelpCircle,
  Lightbulb,
  Loader2,
  MessageSquare,
  Plus,
  RotateCcw,
  Sparkles,
  TrendingUp,
  XCircle,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { interviewApi } from "@/services/api";
import type { InterviewReport, QuestionAnalysis } from "@/types";
import { cn } from "@/lib/utils";

function ScoreBar({
  label,
  score,
  max = 100,
  color = "bg-primary",
}: {
  label: string;
  score: number;
  max?: number;
  color?: string;
}) {
  const pct = Math.min(100, Math.max(0, Math.round((score / max) * 100)));
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-foreground">{label}</span>
        <span className="font-bold tabular-nums">
          {score}
          <span className="text-[11px] font-normal text-muted-foreground">
            {max === 100 ? "%" : `/${max}`}
          </span>
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={`h-full rounded-full transition-all duration-700 ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function ScoreRing({ score }: { score: number }) {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  let strokeColor = "stroke-primary";
  let textColor = "text-primary";
  if (score >= 85) {
    strokeColor = "stroke-emerald-500";
    textColor = "text-emerald-600 dark:text-emerald-400";
  } else if (score >= 70) {
    strokeColor = "stroke-primary";
    textColor = "text-primary";
  } else if (score >= 50) {
    strokeColor = "stroke-amber-500";
    textColor = "text-amber-600 dark:text-amber-400";
  } else {
    strokeColor = "stroke-destructive";
    textColor = "text-destructive";
  }

  return (
    <div className="relative flex items-center justify-center">
      <svg width="144" height="144" viewBox="0 0 144 144" className="rotate-[-90deg]">
        <circle
          cx="72"
          cy="72"
          r={radius}
          fill="none"
          strokeWidth="9"
          className="stroke-muted"
        />
        <circle
          cx="72"
          cy="72"
          r={radius}
          fill="none"
          strokeWidth="9"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className={cn("transition-all duration-1000", strokeColor)}
        />
      </svg>
      <div className="absolute text-center flex flex-col items-center">
        <span className={cn("text-3xl font-extrabold tracking-tight tabular-nums", textColor)}>
          {score}%
        </span>
        <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
          Overall
        </span>
      </div>
    </div>
  );
}

function QuestionCard({ qa, index }: { qa: QuestionAnalysis; index: number }) {
  const [open, setOpen] = useState(true);

  const scoreBadgeVariant =
    qa.score >= 8
      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
      : qa.score >= 6
      ? "bg-primary/10 text-primary border-primary/20"
      : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20";

  return (
    <Card className="overflow-hidden border-border/80 transition-all hover:border-primary/30">
      <div
        onClick={() => setOpen(!open)}
        className="flex cursor-pointer items-start justify-between gap-3 p-4 select-none hover:bg-accent/30 transition-colors"
      >
        <div className="flex items-start gap-3">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-bold text-foreground">
            {index + 1}
          </span>
          <p className="text-sm font-semibold leading-snug text-foreground">{qa.question}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span
            className={cn(
              "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold tabular-nums",
              scoreBadgeVariant,
            )}
          >
            {qa.score}/10
          </span>
          <ChevronDown
            className={cn(
              "size-4 text-muted-foreground transition-transform duration-200",
              open ? "rotate-180" : "",
            )}
          />
        </div>
      </div>

      {open && (
        <CardContent className="space-y-3.5 border-t border-border/60 bg-card p-4 pt-3.5 text-xs">
          {/* Answer quote */}
          <div className="rounded-lg bg-muted/40 p-3">
            <p className="font-semibold text-foreground mb-1">Your response:</p>
            <p className="text-muted-foreground italic leading-relaxed">
              "{qa.answer || "No response recorded."}"
            </p>
          </div>

          {/* Feedback grid */}
          <div className="grid gap-2.5 sm:grid-cols-2">
            {qa.what_went_well && (
              <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 space-y-1">
                <div className="flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="size-3.5" />
                  <span>Strengths in answer</span>
                </div>
                <p className="text-muted-foreground leading-relaxed">{qa.what_went_well}</p>
              </div>
            )}

            {qa.what_to_improve && (
              <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 space-y-1">
                <div className="flex items-center gap-1.5 font-semibold text-amber-600 dark:text-amber-400">
                  <AlertCircle className="size-3.5" />
                  <span>Area for refinement</span>
                </div>
                <p className="text-muted-foreground leading-relaxed">{qa.what_to_improve}</p>
              </div>
            )}
          </div>
        </CardContent>
      )}
    </Card>
  );
}

export default function ReportPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [report, setReport] = useState<InterviewReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    interviewApi
      .report(params.id)
      .then(setReport)
      .catch(() => setError("Could not load performance evaluation report."))
      .finally(() => setLoading(false));
  }, [params.id]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 space-y-3">
        <Loader2 className="size-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Evaluating your interview responses…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-xl py-12 text-center space-y-4">
        <p className="text-sm font-semibold text-destructive">{error}</p>
        <Link href="/dashboard/interviews">
          <Button variant="outline" size="sm">
            <ArrowLeft className="mr-2 size-4" />
            Back to interviews
          </Button>
        </Link>
      </div>
    );
  }

  const ev = report?.evaluation;
  const rp = report?.report;
  const topics = report?.topic_scores ?? [];
  const questions = rp?.question_analysis ?? [];

  if (!ev) {
    return (
      <div className="mx-auto max-w-2xl space-y-6 text-center py-12">
        <div className="flex justify-center">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
            <Loader2 className="size-7 animate-spin" />
          </span>
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-bold">Evaluation in progress</h1>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            Your voice responses have been saved and are currently being analyzed by our AI scoring
            pipeline. Refresh in a few moments to view the full scorecard.
          </p>
        </div>
        <Button onClick={() => window.location.reload()} variant="outline" className="gap-2">
          <RotateCcw className="size-4" />
          Check status
        </Button>
      </div>
    );
  }

  const score = ev.overall_score;
  const performanceLabel =
    score >= 85
      ? "Outstanding Performance"
      : score >= 75
      ? "Strong Demonstration"
      : score >= 60
      ? "Solid Foundation"
      : "Needs Practice";

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      {/* Header & Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <Link
            href="/dashboard/interviews"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors mb-2"
          >
            <ArrowLeft className="size-3.5" />
            Back to interview history
          </Link>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Evaluation Scorecard</h1>
          <p className="text-sm text-muted-foreground">
            Comprehensive AI breakdown of your technical proficiency and communication style.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/dashboard/interviews/new">
            <Button size="sm" className="gap-1.5 shadow-xs shadow-primary/20">
              <Plus className="size-4" />
              Practice another role
            </Button>
          </Link>
        </div>
      </div>

      {/* Hero Scorecard Banner */}
      <Card className="border-primary/20 bg-linear-to-br from-primary/5 via-card to-card overflow-hidden">
        <CardContent className="p-6 sm:p-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="flex flex-col items-center sm:flex-row gap-6 text-center sm:text-left">
              <ScoreRing score={score} />
              <div className="space-y-1.5">
                <Badge variant="secondary" className="text-xs font-semibold px-2.5 py-0.5">
                  Final AI Score
                </Badge>
                <h2 className="text-2xl font-bold text-foreground">{performanceLabel}</h2>
                <p className="text-xs text-muted-foreground max-w-md">
                  Evaluated across technical depth, structured communication, and problem-solving
                  agility.
                </p>
              </div>
            </div>

            {/* Quick KPI stats */}
            <div className="grid grid-cols-2 gap-3 w-full md:w-auto shrink-0">
              <div className="rounded-xl border border-border/60 bg-card/80 p-3 text-center">
                <p className="text-xs text-muted-foreground font-medium">Questions</p>
                <p className="text-lg font-bold text-foreground tabular-nums">
                  {questions.length || 10}
                </p>
              </div>
              <div className="rounded-xl border border-border/60 bg-card/80 p-3 text-center">
                <p className="text-xs text-muted-foreground font-medium">Strengths</p>
                <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {rp?.strengths?.length ?? 0}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Core Competencies & Topic Breakdown */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Core Competencies */}
        <Card className="border-border/80">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">Core Competencies</CardTitle>
            <CardDescription className="text-xs">
              Algorithmic scoring across primary candidate dimensions
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <ScoreBar
              label="Technical Knowledge"
              score={ev.technical_score}
              color="bg-primary"
            />
            <ScoreBar
              label="Communication & Clarity"
              score={ev.communication_score}
              color="bg-emerald-500"
            />
            <ScoreBar
              label="Problem Solving & Logic"
              score={ev.problem_solving_score}
              color="bg-indigo-500"
            />
            <ScoreBar
              label="Answer Relevance"
              score={ev.relevance_score}
              color="bg-violet-500"
            />
            <ScoreBar
              label="Confidence & Delivery"
              score={ev.confidence_score}
              color="bg-teal-500"
            />
            {ev.depth_score != null && (
              <ScoreBar
                label="Technical Depth"
                score={ev.depth_score}
                color="bg-blue-500"
              />
            )}
          </CardContent>
        </Card>

        {/* Topic Breakdown / Final Assessment */}
        <div className="space-y-6">
          {topics.length > 0 && (
            <Card className="border-border/80">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold">Topic Proficiency</CardTitle>
                <CardDescription className="text-xs">
                  Specific domain knowledge coverage
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {topics.map((t) => (
                  <ScoreBar key={t.topic} label={t.topic} score={t.score} color="bg-primary" />
                ))}
              </CardContent>
            </Card>
          )}

          {ev.final_assessment && (
            <Card className="border-border/80 bg-muted/20">
              <CardHeader className="pb-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="size-4 text-primary" />
                  <CardTitle className="text-sm font-semibold">Executive Assessment</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {ev.final_assessment}
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Strengths & Growth Areas */}
      {rp && (rp.strengths.length > 0 || rp.weaknesses.length > 0) && (
        <div className="grid gap-6 md:grid-cols-2">
          {rp.strengths.length > 0 && (
            <Card className="border-emerald-500/20 bg-emerald-500/5">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
                  <CardTitle className="text-base font-semibold text-emerald-600 dark:text-emerald-400">
                    Demonstrated Strengths
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-xs text-foreground/90">
                  {rp.strengths.map((s, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-emerald-500 font-bold">•</span>
                      <span className="leading-relaxed">{s}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {rp.weaknesses.length > 0 && (
            <Card className="border-amber-500/20 bg-amber-500/5">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  <AlertCircle className="size-4 text-amber-600 dark:text-amber-400" />
                  <CardTitle className="text-base font-semibold text-amber-600 dark:text-amber-400">
                    Key Areas for Improvement
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-xs text-foreground/90">
                  {rp.weaknesses.map((w, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-amber-500 font-bold">•</span>
                      <span className="leading-relaxed">{w}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Question by question analysis */}
      {questions.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold tracking-tight">Question Analysis</h2>
              <p className="text-xs text-muted-foreground">
                Detailed evaluation of each response and follow-up
              </p>
            </div>
            <span className="text-xs font-semibold text-muted-foreground">
              {questions.length} questions evaluated
            </span>
          </div>
          <div className="space-y-3">
            {questions.map((qa, i) => (
              <QuestionCard key={i} qa={qa} index={i} />
            ))}
          </div>
        </div>
      )}

      {/* Recommended Learning / Next Steps */}
      {rp && rp.recommendations.length > 0 && (
        <Card className="border-primary/20 bg-card">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <BookOpen className="size-4 text-primary" />
              <CardTitle className="text-base font-semibold">Curated Next Steps</CardTitle>
            </div>
            <CardDescription className="text-xs">
              Targeted subjects and concepts to review before your next live interview
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {rp.recommendations.map((rec, i) => (
                <div
                  key={i}
                  className="flex items-start gap-2.5 rounded-lg border border-border/60 bg-muted/20 p-3 text-xs"
                >
                  <Lightbulb className="size-4 text-amber-500 shrink-0 mt-0.5" />
                  <span className="text-muted-foreground leading-relaxed">{rec}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Action footer */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-xl border border-border/80 bg-card p-5">
        <div>
          <p className="text-sm font-semibold">Ready to test your improvements?</p>
          <p className="text-xs text-muted-foreground">
            Apply the feedback in another mock session to track your growth rate.
          </p>
        </div>
        <Link href="/dashboard/interviews/new">
          <Button className="w-full sm:w-auto gap-2 shadow-sm shadow-primary/20 font-semibold">
            <Plus className="size-4" />
            Start new interview
          </Button>
        </Link>
      </div>
    </div>
  );
}
