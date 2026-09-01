"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { interviewApi } from "@/services/api";
import type { InterviewReport, QuestionAnalysis } from "@/types";
import { RotateCcw } from "lucide-react";

function ScoreBar({ label, score, max = 100 }: { label: string; score: number; max?: number }) {
  const pct = Math.round((score / max) * 100);
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium">{score}{max === 100 ? "%" : `/${max}`}</span>
      </div>
      <Progress value={pct} />
    </div>
  );
}

function ScoreRing({ score }: { score: number }) {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const color = score >= 80 ? "text-emerald-500" : score >= 60 ? "text-amber-500" : "text-red-500";

  return (
    <div className="relative flex items-center justify-center">
      <svg width="140" height="140" viewBox="0 0 140 140">
        <circle cx="70" cy="70" r={radius} fill="none" stroke="currentColor" strokeWidth="8" className="text-muted" />
        <circle
          cx="70" cy="70" r={radius} fill="none" stroke="currentColor" strokeWidth="8"
          strokeDasharray={circumference} strokeDashoffset={offset}
          strokeLinecap="round" transform="rotate(-90 70 70)" className={color}
        />
      </svg>
      <div className="absolute text-center">
        <p className="text-3xl font-bold">{score}</p>
        <p className="text-xs text-muted-foreground">/ 100</p>
      </div>
    </div>
  );
}

function QuestionCard({ qa, index }: { qa: QuestionAnalysis; index: number }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-sm font-medium leading-snug">Q{index + 1}: {qa.question}</CardTitle>
          <Badge variant={qa.score >= 7 ? "default" : qa.score >= 5 ? "secondary" : "destructive"}>
            {qa.score}/10
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        <p className="text-muted-foreground"><span className="font-medium text-foreground">Your answer:</span> {qa.answer}</p>
        {qa.what_went_well && <p className="text-emerald-600 dark:text-emerald-400">{qa.what_went_well}</p>}
        {qa.what_to_improve && <p className="text-amber-600 dark:text-amber-400">{qa.what_to_improve}</p>}
      </CardContent>
    </Card>
  );
}

export default function ReportPage() {
  const params = useParams<{ id: string }>();
  const [report, setReport] = useState<InterviewReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    interviewApi
      .report(params.id)
      .then(setReport)
      .catch(() => setError("Could not load report"))
      .finally(() => setLoading(false));
  }, [params.id]);

  if (loading) return <p className="text-muted-foreground">Loading report...</p>;
  if (error) return <p className="text-destructive">{error}</p>;

  const ev = report?.evaluation;
  const rp = report?.report;
  const topics = report?.topic_scores ?? [];
  const questions = rp?.question_analysis ?? [];

  if (!ev) {
    return (
      <div className="space-y-6">
        <div>
          <p className="text-sm text-muted-foreground">Interview complete</p>
          <h1 className="text-3xl font-semibold tracking-tight">Performance report</h1>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Evaluation pending</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Your interview has been saved. The AI evaluation is being processed. Check back shortly.
          </CardContent>
        </Card>
      </div>
    );
  }

  const overallLabel =
    ev.overall_score >= 80 ? "Strong Performance" : ev.overall_score >= 60 ? "Good Performance" : "Needs Improvement";

  return (
    <div className="space-y-8">
      <div className="flex flex-col items-center gap-4 text-center">
        <p className="text-sm text-muted-foreground">Interview Complete</p>
        <ScoreRing score={ev.overall_score} />
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{overallLabel}</h1>
          <p className="text-muted-foreground">Overall Score: {ev.overall_score} / 100</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Performance Breakdown</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <ScoreBar label="Technical Knowledge" score={ev.technical_score} />
          <ScoreBar label="Communication" score={ev.communication_score} />
          <ScoreBar label="Problem Solving" score={ev.problem_solving_score} />
          <ScoreBar label="Relevance" score={ev.relevance_score} />
          <ScoreBar label="Confidence" score={ev.confidence_score} />
          {ev.depth_score != null && <ScoreBar label="Depth" score={ev.depth_score} />}
        </CardContent>
      </Card>

      {topics.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Topic Scores</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {topics.map((t) => (
              <ScoreBar key={t.topic} label={t.topic} score={t.score} />
            ))}
          </CardContent>
        </Card>
      )}

      {rp && (
        <div className="grid gap-4 md:grid-cols-2">
          {rp.strengths.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-emerald-600 dark:text-emerald-400">Strengths</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-1 text-sm">
                  {rp.strengths.map((s, i) => <li key={i}>- {s}</li>)}
                </ul>
              </CardContent>
            </Card>
          )}
          {rp.weaknesses.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-amber-600 dark:text-amber-400">Areas to Improve</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-1 text-sm">
                  {rp.weaknesses.map((w, i) => <li key={i}>- {w}</li>)}
                </ul>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {questions.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Question-by-Question Analysis</h2>
          {questions.map((qa, i) => <QuestionCard key={i} qa={qa} index={i} />)}
        </div>
      )}

      {rp && rp.recommendations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recommended Learning Areas</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-1 text-sm">
              {rp.recommendations.map((r, i) => <li key={i}>- {r}</li>)}
            </ul>
          </CardContent>
        </Card>
      )}

      {ev.final_assessment && (
        <Card>
          <CardHeader>
            <CardTitle>Final Assessment</CardTitle>
          </CardHeader>
          <CardContent className="text-sm leading-relaxed">{ev.final_assessment}</CardContent>
        </Card>
      )}

      {questions.some((q) => q.score < 7) && (
        <Card className="border-dashed">
          <CardHeader>
            <CardTitle>Coaching Mode</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>You had some questions where you could improve. Would you like to practice them again?</p>
            <div className="flex flex-wrap gap-2">
              {questions
                .filter((q) => q.score < 7)
                .map((q, i) => (
                  <Button key={i} variant="outline" size="sm">
                    <RotateCcw className="mr-1 h-3 w-3" />
                    Retry: {q.question.slice(0, 40)}...
                  </Button>
                ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
