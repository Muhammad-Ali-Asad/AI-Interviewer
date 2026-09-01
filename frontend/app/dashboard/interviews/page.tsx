"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { interviewApi } from "@/services/api";
import type { Interview } from "@/types";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, Trash2 } from "lucide-react";

function StatusDot({ status }: { status: string }) {
  const color =
    status === "completed" ? "bg-emerald-500" :
    status === "in_progress" ? "bg-blue-500" :
    status === "evaluating" ? "bg-amber-500" :
    status === "ready" ? "bg-violet-500" :
    "bg-muted";
  return <span className={`inline-block h-2 w-2 rounded-full ${color}`} />;
}

export default function InterviewHistoryPage() {
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    loadInterviews();
  }, []);

  async function loadInterviews() {
    try {
      const data = await interviewApi.list();
      setInterviews(data);
    } catch {
      setInterviews([]);
    }
  }

  async function handleDelete(e: React.MouseEvent, interviewId: string) {
    e.preventDefault();
    e.stopPropagation();

    if (!confirm("Are you sure you want to permanently delete this interview and all its data?")) {
      return;
    }

    setDeletingId(interviewId);
    try {
      await interviewApi.delete(interviewId);
      setInterviews((prev) => prev.filter((i) => i.id !== interviewId));
    } catch (err) {
      alert("Failed to delete interview");
    } finally {
      setDeletingId(null);
    }
  }

  const completed = interviews.filter((i) => i.status === "completed");
  const inProgress = interviews.filter((i) => i.status === "in_progress" || i.status === "ready" || i.status === "draft" || i.status === "evaluating");

  function hrefFor(interview: Interview) {
    if (interview.status === "completed") return `/dashboard/interviews/${interview.id}/report`;
    if (interview.status === "in_progress") return `/dashboard/interviews/${interview.id}/room`;
    return `/dashboard/interviews/${interview.id}`;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-semibold tracking-tight">Interview history</h1>
        <Link href="/dashboard/interviews/new">
          <Button size="sm">New Interview</Button>
        </Link>
      </div>

      {inProgress.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-sm font-medium text-muted-foreground">In Progress & Drafts</h2>
          {inProgress.map((interview) => (
            <div key={interview.id} className="group relative">
              <Link href={hrefFor(interview)}>
                <Card className="transition-colors hover:bg-muted/50">
                  <CardContent className="flex items-center justify-between py-4 pr-14">
                    <div className="flex items-center gap-3">
                      <StatusDot status={interview.status} />
                      <div>
                        <p className="font-medium">{interview.target_role} Interview</p>
                        <p className="text-xs text-muted-foreground">
                          {interview.interview_type} · {interview.experience_level}
                        </p>
                      </div>
                    </div>
                    <Badge variant="outline">{interview.status.replace("_", " ")}</Badge>
                  </CardContent>
                </Card>
              </Link>
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground opacity-70 hover:bg-destructive/10 hover:text-destructive"
                onClick={(e) => handleDelete(e, interview.id)}
                disabled={deletingId === interview.id}
                title="Delete interview"
              >
                {deletingId === interview.id ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Trash2 className="size-4" />
                )}
              </Button>
            </div>
          ))}
        </div>
      )}

      <div className="space-y-2">
        <h2 className="text-sm font-medium text-muted-foreground">
          {completed.length > 0 ? `Completed (${completed.length})` : "History"}
        </h2>
        {completed.map((interview) => (
          <div key={interview.id} className="group relative">
            <Link href={hrefFor(interview)}>
              <Card className="transition-colors hover:bg-muted/50">
                <CardContent className="flex items-center justify-between py-4 pr-14">
                  <div className="flex items-center gap-3">
                    <StatusDot status={interview.status} />
                    <div>
                      <p className="font-medium">{interview.target_role} Interview</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(interview.completed_at ?? interview.created_at).toLocaleDateString()} · {interview.interview_type}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {interview.overall_score != null && (
                      <span className="text-lg font-semibold tabular-nums">{interview.overall_score}%</span>
                    )}
                    <Badge variant="outline">Completed</Badge>
                  </div>
                </CardContent>
              </Card>
            </Link>
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground opacity-70 hover:bg-destructive/10 hover:text-destructive"
              onClick={(e) => handleDelete(e, interview.id)}
              disabled={deletingId === interview.id}
              title="Delete interview"
            >
              {deletingId === interview.id ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Trash2 className="size-4" />
              )}
            </Button>
          </div>
        ))}
        {interviews.length === 0 && (
          <p className="text-sm text-muted-foreground">No interviews yet. Create your first one.</p>
        )}
      </div>
    </div>
  );
}
