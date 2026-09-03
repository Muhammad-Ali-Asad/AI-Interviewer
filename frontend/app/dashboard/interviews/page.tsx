"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { interviewApi } from "@/services/api";
import type { Interview } from "@/types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, Trash2, Plus, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; dotColor: string; bg: string }> = {
    completed: {
      label: "Completed",
      dotColor: "bg-emerald-500",
      bg: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    },
    in_progress: {
      label: "In progress",
      dotColor: "bg-blue-500",
      bg: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
    },
    evaluating: {
      label: "Evaluating",
      dotColor: "bg-amber-500",
      bg: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
    },
    ready: {
      label: "Ready",
      dotColor: "bg-violet-500",
      bg: "bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20",
    },
    draft: {
      label: "Draft",
      dotColor: "bg-muted-foreground",
      bg: "bg-muted text-muted-foreground border-border",
    },
  };

  const item = map[status] ?? {
    label: status,
    dotColor: "bg-muted-foreground",
    bg: "bg-muted text-muted-foreground border-border",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        item.bg,
      )}
    >
      <span className={cn("size-1.5 rounded-full", item.dotColor)} />
      {item.label}
    </span>
  );
}

export default function InterviewHistoryPage() {
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    loadInterviews();
  }, []);

  async function loadInterviews() {
    setLoading(true);
    try {
      const data = await interviewApi.list();
      setInterviews(data);
    } catch {
      setInterviews([]);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(e: React.MouseEvent, interviewId: string) {
    e.preventDefault();
    e.stopPropagation();

    if (!confirm("Are you sure you want to permanently delete this interview?")) {
      return;
    }

    setDeletingId(interviewId);
    try {
      await interviewApi.delete(interviewId);
      setInterviews((prev) => prev.filter((i) => i.id !== interviewId));
    } catch {
      alert("Failed to delete interview");
    } finally {
      setDeletingId(null);
    }
  }

  function hrefFor(interview: Interview) {
    if (interview.status === "completed") return `/dashboard/interviews/${interview.id}/report`;
    if (interview.status === "in_progress") return `/dashboard/interviews/${interview.id}/room`;
    return `/dashboard/interviews/${interview.id}`;
  }

  const completed = interviews.filter((i) => i.status === "completed");
  const active = interviews.filter((i) => i.status !== "completed");

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Interview history</h1>
          <p className="text-sm text-muted-foreground">All your past and in-progress sessions.</p>
        </div>
        <Link href="/dashboard/interviews/new">
          <Button size="sm" className="gap-1.5 shadow-sm shadow-primary/20">
            <Plus className="size-4" />
            New interview
          </Button>
        </Link>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-xl bg-muted/60" />
          ))}
        </div>
      ) : interviews.length === 0 ? (
        <Card className="p-12 text-center">
          <p className="font-semibold">No interviews yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Get started by creating your first mock interview.
          </p>
          <Link href="/dashboard/interviews/new" className="mt-4 inline-block">
            <Button size="sm">Create first interview</Button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Active / in progress */}
          {active.length > 0 && (
            <div className="space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                In progress & ready ({active.length})
              </h2>
              <div className="space-y-2">
                {active.map((item) => (
                  <div key={item.id} className="group relative">
                    <Link href={hrefFor(item)}>
                      <Card className="transition-all hover:border-primary/40 hover:shadow-xs">
                        <CardContent className="flex items-center justify-between p-4 pr-14">
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-sm">{item.target_role}</span>
                              <ArrowUpRight className="size-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                            <p className="text-xs text-muted-foreground capitalize">
                              {item.interview_type.replace("_", " ")} · {item.experience_level} level
                            </p>
                          </div>
                          <StatusBadge status={item.status} />
                        </CardContent>
                      </Card>
                    </Link>
                    <button
                      type="button"
                      onClick={(e) => handleDelete(e, item.id)}
                      disabled={deletingId === item.id}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-2 text-muted-foreground opacity-0 transition-all hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100"
                      title="Delete"
                    >
                      {deletingId === item.id ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <Trash2 className="size-4" />
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Completed */}
          {completed.length > 0 && (
            <div className="space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Completed ({completed.length})
              </h2>
              <div className="space-y-2">
                {completed.map((item) => (
                  <div key={item.id} className="group relative">
                    <Link href={hrefFor(item)}>
                      <Card className="transition-all hover:border-primary/40 hover:shadow-xs">
                        <CardContent className="flex items-center justify-between p-4 pr-14">
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-sm">{item.target_role}</span>
                              <ArrowUpRight className="size-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                            <p className="text-xs text-muted-foreground">
                              {new Date(item.completed_at ?? item.created_at).toLocaleDateString(
                                undefined,
                                { month: "short", day: "numeric", year: "numeric" },
                              )}{" "}
                              · {item.interview_type.replace("_", " ")}
                            </p>
                          </div>
                          <div className="flex items-center gap-3">
                            {item.overall_score != null && (
                              <span className="text-base font-bold tabular-nums">
                                {item.overall_score}%
                              </span>
                            )}
                            <StatusBadge status="completed" />
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                    <button
                      type="button"
                      onClick={(e) => handleDelete(e, item.id)}
                      disabled={deletingId === item.id}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-2 text-muted-foreground opacity-0 transition-all hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100"
                      title="Delete"
                    >
                      {deletingId === item.id ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <Trash2 className="size-4" />
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
