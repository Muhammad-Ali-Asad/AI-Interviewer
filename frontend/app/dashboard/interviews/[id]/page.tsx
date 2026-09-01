"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { interviewApi } from "@/services/api";
import type { Interview, InterviewPlan } from "@/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function InterviewLobbyPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [interview, setInterview] = useState<Interview | null>(null);
  const [plan, setPlan] = useState<InterviewPlan | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    interviewApi
      .get(params.id)
      .then(async (item) => {
        setInterview(item);
        try {
          setPlan(await interviewApi.prepare(params.id));
        } catch {
          setPlan(null);
        }
      })
      .catch(() => setError("Interview not found"));
  }, [params.id]);

  async function start() {
    await interviewApi.start(params.id);
    router.push(`/dashboard/interviews/${params.id}/room`);
  }

  if (error) return <p className="text-destructive">{error}</p>;
  if (!interview) return <p className="text-muted-foreground">Loading lobby...</p>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Interview lobby</h1>
        <p className="text-muted-foreground">
          {interview.target_role} · {interview.experience_level} · {interview.interview_type}
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Interview plan</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Duration: {plan?.estimated_duration ?? interview.configuration?.duration_minutes} minutes
          </p>
          <div className="flex flex-wrap gap-2">
            {(plan?.topics ?? []).map((topic) => (
              <Badge key={topic} variant="secondary">
                {topic}
              </Badge>
            ))}
          </div>
          <p className="text-sm text-muted-foreground">
            LiveKit voice interview starts in the next step. Microphone access will be requested.
          </p>
          <Button onClick={start}>Enter interview room</Button>
        </CardContent>
      </Card>
    </div>
  );
}
