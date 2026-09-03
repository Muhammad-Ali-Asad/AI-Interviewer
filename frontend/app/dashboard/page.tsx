"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Plus, ArrowRight, TrendingUp, Award, Clock, Sparkles } from "lucide-react";
import { dashboardApi, interviewApi } from "@/services/api";
import type { DashboardAnalytics, Interview } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; className: string }> = {
    completed: {
      label: "Completed",
      className: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    },
    in_progress: {
      label: "In progress",
      className: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
    },
    evaluating: {
      label: "Evaluating",
      className: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
    },
    ready: {
      label: "Ready",
      className: "bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20",
    },
    draft: {
      label: "Draft",
      className: "bg-muted text-muted-foreground border-border",
    },
  };

  const current = map[status] ?? { label: status, className: "" };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${current.className}`}
    >
      {current.label}
    </span>
  );
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardAnalytics | null>(null);
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([dashboardApi.analytics(), interviewApi.list()])
      .then(([analytics, items]) => {
        setStats(analytics);
        setInterviews(items.slice(0, 5));
      })
      .catch(() => setError("Could not load dashboard data."))
      .finally(() => setLoading(false));
  }, []);

  const statCards = [
    {
      label: "Total interviews",
      value: stats ? String(stats.total_interviews) : "—",
      sub: "All-time completed",
      icon: Clock,
    },
    {
      label: "Average score",
      value: stats ? `${stats.average_score}%` : "—",
      sub: "Across all topics",
      icon: Award,
    },
    {
      label: "Best score",
      value: stats ? `${stats.best_score}%` : "—",
      sub: "Your highest result",
      icon: Sparkles,
    },
    {
      label: "Improvement",
      value:
        stats != null
          ? `${stats.improvement_percentage > 0 ? "+" : ""}${stats.improvement_percentage}%`
          : "—",
      sub: "Vs first interview",
      icon: TrendingUp,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Top row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Overview</h1>
          <p className="text-sm text-muted-foreground">
            Track your interview performance and pick up where you left off.
          </p>
        </div>
        <Link href="/dashboard/interviews/new">
          <Button className="gap-1.5 shadow-sm shadow-primary/20">
            <Plus className="size-4" />
            New interview
          </Button>
        </Link>
      </div>

      {error && (
        <p className="rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>
      )}

      {/* Metric cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card) => (
          <Card key={card.label} className="relative overflow-hidden">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {card.label}
              </CardTitle>
              <card.icon className="size-4 text-muted-foreground/60" />
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold tracking-tight">{card.value}</p>
              <p className="mt-1 text-xs text-muted-foreground">{card.sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Recent interviews */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base font-semibold">Recent interviews</CardTitle>
            <p className="text-xs text-muted-foreground">Your 5 most recent practice sessions</p>
          </div>
          {interviews.length > 0 && (
            <Link
              href="/dashboard/interviews"
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              View all
              <ArrowRight className="size-3" />
            </Link>
          )}
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-14 animate-pulse rounded-lg bg-muted/60" />
              ))}
            </div>
          ) : interviews.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <p className="text-sm font-medium">No interviews yet</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Create your first practice interview to start tracking progress.
              </p>
              <Link href="/dashboard/interviews/new" className="mt-4">
                <Button size="sm">Create first interview</Button>
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-border/60">
              {interviews.map((interview) => (
                <Link
                  key={interview.id}
                  href={
                    interview.status === "completed"
                      ? `/dashboard/interviews/${interview.id}/report`
                      : `/dashboard/interviews/${interview.id}`
                  }
                  className="flex items-center justify-between py-3.5 transition-colors hover:bg-accent/40 rounded-lg px-2 -mx-2"
                >
                  <div className="space-y-0.5">
                    <p className="text-sm font-medium leading-none">
                      {interview.target_role}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(interview.created_at).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}{" "}
                      · {interview.interview_type}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    {interview.overall_score != null && (
                      <span className="text-sm font-semibold tabular-nums">
                        {interview.overall_score}%
                      </span>
                    )}
                    <StatusBadge status={interview.status} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
