"use client";

import { useEffect, useState } from "react";
import { dashboardApi, interviewApi } from "@/services/api";
import type { DashboardAnalytics, Interview } from "@/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { Award, Clock, Sparkles, TrendingUp } from "lucide-react";

function ScoreBar({ label, count, total, color }: { label: string; count: number; total: number; color: string }) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-semibold tabular-nums">
          {count} <span className="font-normal text-muted-foreground">({pct}%)</span>
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
        <div className={`h-full rounded-full transition-all duration-500 ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default function AnalyticsPage() {
  const [stats, setStats] = useState<DashboardAnalytics | null>(null);
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([dashboardApi.analytics(), interviewApi.list()])
      .then(([analytics, items]) => {
        setStats(analytics);
        setInterviews(items);
      })
      .finally(() => setLoading(false));
  }, []);

  const scoredInterviews = interviews
    .filter((i) => i.overall_score != null)
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

  const totalScored = scoredInterviews.length;

  const scoreBrackets = [
    { label: "90–100% · Excellent", count: scoredInterviews.filter((i) => (i.overall_score ?? 0) >= 90).length, color: "bg-emerald-500" },
    { label: "80–89% · Strong", count: scoredInterviews.filter((i) => (i.overall_score ?? 0) >= 80 && (i.overall_score ?? 0) < 90).length, color: "bg-primary" },
    { label: "70–79% · Good", count: scoredInterviews.filter((i) => (i.overall_score ?? 0) >= 70 && (i.overall_score ?? 0) < 80).length, color: "bg-amber-500" },
    { label: "Below 70% · Needs work", count: scoredInterviews.filter((i) => (i.overall_score ?? 0) < 70).length, color: "bg-destructive" },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Analytics</h1>
        <p className="text-sm text-muted-foreground">
          Detailed metrics and trends from all your completed interviews.
        </p>
      </div>

      {/* KPI stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Interviews completed", value: stats?.total_interviews ?? 0, icon: Clock },
          { label: "Average score", value: stats ? `${stats.average_score}%` : "—", icon: Award },
          { label: "Best score", value: stats ? `${stats.best_score}%` : "—", icon: Sparkles },
          {
            label: "Improvement rate",
            value: stats?.improvement_percentage != null
              ? `${stats.improvement_percentage > 0 ? "+" : ""}${stats.improvement_percentage}%`
              : "—",
            icon: TrendingUp,
          },
        ].map((item) => (
          <Card key={item.label}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                {item.label}
              </CardTitle>
              <item.icon className="size-4 text-muted-foreground/60" />
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold tracking-tight">{item.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Score distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold">Score distribution</CardTitle>
            <CardDescription>Breakdown across {totalScored} scored sessions</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {totalScored === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Complete a practice session to see your score distribution.
              </p>
            ) : (
              scoreBrackets.map((b) => (
                <ScoreBar key={b.label} label={b.label} count={b.count} total={totalScored} color={b.color} />
              ))
            )}
          </CardContent>
        </Card>

        {/* Recent sessions */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold">Recent scored sessions</CardTitle>
            <CardDescription>Last 6 interviews with evaluation reports</CardDescription>
          </CardHeader>
          <CardContent>
            {scoredInterviews.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No scored sessions yet.
              </p>
            ) : (
              <div className="divide-y divide-border/60">
                {scoredInterviews.slice(-6).reverse().map((item) => (
                  <Link
                    key={item.id}
                    href={`/dashboard/interviews/${item.id}/report`}
                    className="flex items-center justify-between py-2.5 px-2 -mx-2 rounded-lg hover:bg-accent/40 transition-colors"
                  >
                    <div>
                      <p className="text-sm font-medium">{item.target_role}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(item.created_at).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                        })}
                      </p>
                    </div>
                    <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary tabular-nums">
                      {item.overall_score}%
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
