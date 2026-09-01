"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { dashboardApi, interviewApi } from "@/services/api";
import type { DashboardAnalytics, Interview } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardAnalytics | null>(null);
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([dashboardApi.analytics(), interviewApi.list()])
      .then(([analytics, items]) => {
        setStats(analytics);
        setInterviews(items.slice(0, 5));
      })
      .catch(() => setError("Could not load dashboard data. Is the API running?"));
  }, []);

  const cards = [
    { label: "Interviews", value: stats ? String(stats.total_interviews) : "—" },
    { label: "Average Score", value: stats ? `${stats.average_score}%` : "—" },
    { label: "Best Score", value: stats ? `${stats.best_score}%` : "—" },
    {
      label: "Improvement",
      value: stats ? `${stats.improvement_percentage > 0 ? "+" : ""}${stats.improvement_percentage}%` : "—",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Overview</h1>
          <p className="text-muted-foreground">Your interview performance at a glance.</p>
        </div>
        <Button render={<Link href="/dashboard/interviews/new" />}>Create interview</Button>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <Card key={card.label}>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">{card.label}</CardTitle>
            </CardHeader>
            <CardContent className="text-3xl font-semibold">{card.value}</CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Recent interviews</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {interviews.length === 0 ? (
            <p className="text-sm text-muted-foreground">No interviews yet. Create your first one.</p>
          ) : (
            interviews.map((interview) => (
              <Link
                key={interview.id}
                href={`/dashboard/interviews/${interview.id}`}
                className="flex items-center justify-between rounded-lg border border-border px-4 py-3 hover:bg-accent"
              >
                <div>
                  <p className="font-medium">{interview.target_role} Interview</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(interview.created_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{interview.status}</Badge>
                  {interview.overall_score != null ? <span>{interview.overall_score}%</span> : null}
                </div>
              </Link>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
