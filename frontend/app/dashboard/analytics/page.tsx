"use client";

import { useEffect, useState } from "react";
import { dashboardApi, interviewApi } from "@/services/api";
import type { DashboardAnalytics, Interview } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";

function BarChart({ data }: { data: { label: string; value: number; color?: string }[] }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="space-y-3">
      {data.map((d, i) => (
        <div key={i} className="space-y-1">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground truncate pr-2">{d.label}</span>
            <span className="font-medium tabular-nums">{d.value}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className={`h-full rounded-full transition-all ${d.color ?? "bg-primary"}`}
              style={{ width: `${(d.value / max) * 100}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function ScoreLine({ interviews }: { interviews: { role: string; score: number; date: string }[] }) {
  if (interviews.length === 0) return <p className="text-sm text-muted-foreground">No completed interviews yet.</p>;
  const maxScore = 100;
  const height = 200;
  const width = 100;
  const points = interviews.map((item, i) => ({
    x: (i / Math.max(interviews.length - 1, 1)) * width,
    y: height - (item.score / maxScore) * height,
  }));
  const pathD = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");

  return (
    <div className="space-y-2">
      <svg viewBox={`-2 -2 ${width + 4} ${height + 20}`} className="w-full" style={{ maxHeight: 220 }}>
        <line x1="0" y1={height} x2={width} y2={height} stroke="currentColor" className="text-muted" strokeWidth="0.3" />
        <line x1="0" y1={height * 0.5} x2={width} y2={height * 0.5} stroke="currentColor" className="text-muted" strokeWidth="0.2" strokeDasharray="1 1" />
        <line x1="0" y1="0" x2={width} y2="0" stroke="currentColor" className="text-muted" strokeWidth="0.2" strokeDasharray="1 1" />
        {points.length > 1 && <path d={pathD} fill="none" stroke="currentColor" className="text-primary" strokeWidth="0.8" />}
        {points.map((p, i) => (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r="1.2" fill="currentColor" className="text-primary" />
            <text x={p.x} y={height + 8} textAnchor="middle" className="fill-muted-foreground" fontSize="3">
              {interviews[i].role.slice(0, 8)}
            </text>
            <text x={p.x} y={p.y - 3} textAnchor="middle" className="fill-foreground" fontSize="3" fontWeight="600">
              {interviews[i].score}
            </text>
          </g>
        ))}
        <text x="-1" y={height + 8} textAnchor="end" className="fill-muted-foreground" fontSize="3">0</text>
        <text x="-1" y={height * 0.5 + 1} textAnchor="end" className="fill-muted-foreground" fontSize="3">50</text>
        <text x="-1" y="1" textAnchor="end" className="fill-muted-foreground" fontSize="3">100</text>
      </svg>
    </div>
  );
}

export default function AnalyticsPage() {
  const [stats, setStats] = useState<DashboardAnalytics | null>(null);
  const [interviews, setInterviews] = useState<Interview[]>([]);

  useEffect(() => {
    Promise.all([dashboardApi.analytics(), interviewApi.list()]).then(([analytics, items]) => {
      setStats(analytics);
      setInterviews(items);
    });
  }, []);

  const scoredInterviews = interviews
    .filter((i) => i.overall_score != null)
    .map((i) => ({
      role: i.target_role,
      score: i.overall_score!,
      date: i.completed_at ?? i.created_at,
    }))
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const scoreDistribution = [
    { label: "90-100 (Excellent)", value: scoredInterviews.filter((i) => i.score >= 90).length, color: "bg-emerald-500" },
    { label: "80-89 (Strong)", value: scoredInterviews.filter((i) => i.score >= 80 && i.score < 90).length, color: "bg-blue-500" },
    { label: "70-79 (Good)", value: scoredInterviews.filter((i) => i.score >= 70 && i.score < 80).length, color: "bg-amber-500" },
    { label: "60-69 (Fair)", value: scoredInterviews.filter((i) => i.score >= 60 && i.score < 70).length, color: "bg-orange-500" },
    { label: "Below 60", value: scoredInterviews.filter((i) => i.score < 60).length, color: "bg-red-500" },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">Analytics</h1>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Total Interviews</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold">{stats?.total_interviews ?? 0}</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Average Score</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold">{stats?.average_score ?? 0}%</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Best Score</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold">{stats?.best_score ?? 0}%</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Improvement</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold">
            {stats?.improvement_percentage != null ? `${stats.improvement_percentage > 0 ? "+" : ""}${stats.improvement_percentage}%` : "0%"}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Score Over Time</CardTitle>
        </CardHeader>
        <CardContent>
          <ScoreLine interviews={scoredInterviews} />
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Score Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <BarChart data={scoreDistribution} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Recent Interviews</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {interviews.length === 0 && <p className="text-sm text-muted-foreground">No interviews yet.</p>}
            {interviews.slice(0, 8).map((item) => (
              <Link
                key={item.id}
                href={`/dashboard/interviews/${item.id}/report`}
                className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm transition-colors hover:bg-muted/50"
              >
                <div className="flex flex-col">
                  <span className="font-medium">{item.target_role}</span>
                  <span className="text-xs text-muted-foreground">
                    {new Date(item.created_at).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {item.overall_score != null && (
                    <Badge variant={item.overall_score >= 80 ? "default" : item.overall_score >= 60 ? "secondary" : "destructive"}>
                      {item.overall_score}%
                    </Badge>
                  )}
                  <Badge variant="outline">{item.status}</Badge>
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
