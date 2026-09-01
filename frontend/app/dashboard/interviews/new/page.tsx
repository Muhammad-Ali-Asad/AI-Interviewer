"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { documentApi, interviewApi } from "@/services/api";
import type { JobDescription, Resume } from "@/types";
import { ApiError } from "@/lib/api";

const types = [
  { id: "technical", label: "Technical Interview" },
  { id: "behavioral", label: "Behavioral Interview" },
  { id: "system_design", label: "System Design" },
  { id: "hr", label: "HR Interview" },
  { id: "coding", label: "Coding Interview" },
  { id: "sales", label: "Sales Interview" },
  { id: "custom", label: "Custom Interview" },
];

const roles = [
  "AI Engineer",
  "Software Engineer",
  "Data Scientist",
  "Backend Developer",
  "Frontend Developer",
  "Sales Representative",
];

const levels = [
  { id: "entry", label: "Entry Level" },
  { id: "junior", label: "Junior" },
  { id: "mid", label: "Mid Level" },
  { id: "senior", label: "Senior" },
  { id: "lead", label: "Lead" },
];

export default function NewInterviewPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [error, setError] = useState("");
  const [interviewType, setInterviewType] = useState("technical");
  const [targetRole, setTargetRole] = useState("AI Engineer");
  const [customRole, setCustomRole] = useState("");
  const [experienceLevel, setExperienceLevel] = useState("mid");
  const [resume, setResume] = useState<Resume | null>(null);
  const [job, setJob] = useState<JobDescription | null>(null);
  const [jobText, setJobText] = useState("");
  const [duration, setDuration] = useState(30);
  const [numQuestions, setNumQuestions] = useState(10);
  const [difficulty, setDifficulty] = useState("adaptive");
  const [style, setStyle] = useState("professional");
  const [voice, setVoice] = useState("alloy");
  const [pending, setPending] = useState(false);

  const role = targetRole === "Custom" ? customRole : targetRole;

  async function uploadResume(file: File) {
    setError("");
    try {
      setResume(await documentApi.uploadResume(file));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Resume upload failed");
    }
  }

  async function analyzeJob() {
    setError("");
    try {
      setJob(await documentApi.analyzeJob(jobText, role));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Job analysis failed");
    }
  }

  async function create() {
    setPending(true);
    setError("");
    try {
      const interview = await interviewApi.create({
        interview_type: interviewType,
        target_role: role,
        experience_level: experienceLevel,
        resume_id: resume?.id,
        job_description_id: job?.id,
        configuration: {
          duration_minutes: duration,
          num_questions: numQuestions,
          difficulty,
          style,
          voice,
        },
      });
      await interviewApi.prepare(interview.id);
      router.push(`/dashboard/interviews/${interview.id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not create interview");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="text-sm text-muted-foreground">Step {step} of 6</p>
        <h1 className="text-3xl font-semibold tracking-tight">Create interview</h1>
        <Progress value={(step / 6) * 100} className="mt-4" />
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      {step === 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Interview type</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 sm:grid-cols-2">
            {types.map((item) => (
              <Button
                key={item.id}
                type="button"
                variant={interviewType === item.id ? "default" : "outline"}
                onClick={() => setInterviewType(item.id)}
              >
                {item.label}
              </Button>
            ))}
          </CardContent>
        </Card>
      )}

      {step === 2 && (
        <Card>
          <CardHeader>
            <CardTitle>Target role</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-2 sm:grid-cols-2">
              {roles.concat("Custom").map((item) => (
                <Button
                  key={item}
                  type="button"
                  variant={targetRole === item ? "default" : "outline"}
                  onClick={() => setTargetRole(item)}
                >
                  {item}
                </Button>
              ))}
            </div>
            {targetRole === "Custom" ? (
              <Input
                placeholder="Enter a custom role"
                value={customRole}
                onChange={(event) => setCustomRole(event.target.value)}
              />
            ) : null}
          </CardContent>
        </Card>
      )}

      {step === 3 && (
        <Card>
          <CardHeader>
            <CardTitle>Experience level</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 sm:grid-cols-2">
            {levels.map((item) => (
              <Button
                key={item.id}
                type="button"
                variant={experienceLevel === item.id ? "default" : "outline"}
                onClick={() => setExperienceLevel(item.id)}
              >
                {item.label}
              </Button>
            ))}
          </CardContent>
        </Card>
      )}

      {step === 4 && (
        <Card>
          <CardHeader>
            <CardTitle>Resume</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              type="file"
              accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void uploadResume(file);
              }}
            />
            {resume ? (
              <div className="rounded-lg border border-border p-4 text-sm">
                <p className="font-medium">{resume.extracted?.name ?? resume.filename}</p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {(resume.extracted?.skills ?? []).map((skill) => (
                    <Badge key={skill} variant="secondary">
                      {skill}
                    </Badge>
                  ))}
                </div>
                <p className="mt-3 whitespace-pre-wrap text-muted-foreground">
                  {resume.extracted?.preview ?? resume.raw_text.slice(0, 600)}
                </p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Upload a PDF or DOCX resume to personalize questions.</p>
            )}
          </CardContent>
        </Card>
      )}

      {step === 5 && (
        <Card>
          <CardHeader>
            <CardTitle>Job description</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Label htmlFor="jd">Paste the job description</Label>
            <Textarea id="jd" rows={8} value={jobText} onChange={(event) => setJobText(event.target.value)} />
            <Button type="button" variant="outline" onClick={analyzeJob} disabled={jobText.length < 20}>
              Analyze
            </Button>
            {job ? (
              <div className="flex flex-wrap gap-1">
                {(job.extracted?.required_skills ?? []).map((skill) => (
                  <Badge key={skill} variant="secondary">
                    {skill}
                  </Badge>
                ))}
              </div>
            ) : null}
          </CardContent>
        </Card>
      )}

      {step === 6 && (
        <Card>
          <CardHeader>
            <CardTitle>Interview settings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Duration</Label>
              <div className="mt-2 flex gap-2">
                {[15, 30, 45].map((value) => (
                  <Button key={value} type="button" variant={duration === value ? "default" : "outline"} onClick={() => setDuration(value)}>
                    {value} min
                  </Button>
                ))}
              </div>
            </div>
            <div>
              <Label>Questions</Label>
              <Input
                type="number"
                min={3}
                max={20}
                value={numQuestions}
                onChange={(event) => setNumQuestions(Number(event.target.value))}
              />
            </div>
            <div>
              <Label>Difficulty</Label>
              <div className="mt-2 flex flex-wrap gap-2">
                {["easy", "medium", "hard", "adaptive"].map((value) => (
                  <Button key={value} type="button" variant={difficulty === value ? "default" : "outline"} onClick={() => setDifficulty(value)}>
                    {value}
                  </Button>
                ))}
              </div>
            </div>
            <div>
              <Label>Style</Label>
              <div className="mt-2 flex flex-wrap gap-2">
                {["professional", "friendly", "strict", "technical"].map((value) => (
                  <Button key={value} type="button" variant={style === value ? "default" : "outline"} onClick={() => setStyle(value)}>
                    {value}
                  </Button>
                ))}
              </div>
            </div>
            <div>
              <Label htmlFor="voice">Voice</Label>
              <Input id="voice" value={voice} onChange={(event) => setVoice(event.target.value)} />
            </div>
          </CardContent>
        </Card>
      )}

      <div className="flex justify-between">
        <Button type="button" variant="outline" disabled={step === 1} onClick={() => setStep((value) => value - 1)}>
          Back
        </Button>
        {step < 6 ? (
          <Button type="button" onClick={() => setStep((value) => value + 1)}>
            Continue
          </Button>
        ) : (
          <Button type="button" onClick={create} disabled={pending || !role}>
            {pending ? "Preparing..." : "Create interview"}
          </Button>
        )}
      </div>
    </div>
  );
}
