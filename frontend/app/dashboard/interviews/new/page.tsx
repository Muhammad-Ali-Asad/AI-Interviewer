"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Briefcase,
  ChevronLeft,
  ChevronRight,
  FileText,
  Layers,
  Loader2,
  Sliders,
  Sparkles,
  Upload,
  UserCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { documentApi, interviewApi } from "@/services/api";
import type { JobDescription, Resume } from "@/types";
import { ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";

const types = [
  { id: "technical", label: "Technical", description: "Coding, architecture, algorithms" },
  { id: "behavioral", label: "Behavioral", description: "STAR method, past experiences" },
  { id: "system_design", label: "System Design", description: "Scale, trade-offs, architecture" },
  { id: "hr", label: "HR / Screening", description: "Culture fit, salary, motivation" },
  { id: "coding", label: "Live Coding", description: "Data structures & problem solving" },
  { id: "sales", label: "Sales / BD", description: "Pitching, objection handling" },
  { id: "custom", label: "Custom", description: "Mix and match any topic" },
];

const roles = [
  "AI Engineer",
  "Software Engineer",
  "Full Stack Developer",
  "Backend Developer",
  "Frontend Developer",
  "Data Scientist",
  "Product Manager",
  "DevOps Engineer",
];

const levels = [
  { id: "entry", label: "Entry Level", exp: "0–1 years" },
  { id: "junior", label: "Junior", exp: "1–3 years" },
  { id: "mid", label: "Mid Level", exp: "3–5 years" },
  { id: "senior", label: "Senior", exp: "5–8 years" },
  { id: "lead", label: "Staff / Lead", exp: "8+ years" },
];

const stepMeta = [
  { title: "Interview type", icon: Layers },
  { title: "Target role", icon: Briefcase },
  { title: "Experience", icon: UserCheck },
  { title: "Resume", icon: Upload },
  { title: "Job description", icon: FileText },
  { title: "Settings", icon: Sliders },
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
  const [resumeLoading, setResumeLoading] = useState(false);
  const [job, setJob] = useState<JobDescription | null>(null);
  const [jobText, setJobText] = useState("");
  const [jobLoading, setJobLoading] = useState(false);
  const [duration, setDuration] = useState(30);
  const [numQuestions, setNumQuestions] = useState(10);
  const [difficulty, setDifficulty] = useState("adaptive");
  const [style, setStyle] = useState("professional");
  const [voice, setVoice] = useState("alloy");
  const [pending, setPending] = useState(false);

  const role = targetRole === "Custom" ? customRole : targetRole;

  async function uploadResume(file: File) {
    setError("");
    setResumeLoading(true);
    try {
      setResume(await documentApi.uploadResume(file));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Resume upload failed");
    } finally {
      setResumeLoading(false);
    }
  }

  async function analyzeJob() {
    setError("");
    setJobLoading(true);
    try {
      setJob(await documentApi.analyzeJob(jobText, role));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Job analysis failed");
    } finally {
      setJobLoading(false);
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
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Step header */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>Step {step} of 6 — {stepMeta[step - 1].title}</span>
          <span>{Math.round((step / 6) * 100)}% complete</span>
        </div>
        <Progress value={(step / 6) * 100} className="h-1.5" />
      </div>

      {error && (
        <p className="rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>
      )}

      {/* ── Step 1: Type ────────────────────────────────────────── */}
      {step === 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Choose interview type</CardTitle>
            <CardDescription>
              Select the format that best fits the interview you want to practice.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2.5 sm:grid-cols-2">
            {types.map((item) => {
              const selected = interviewType === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setInterviewType(item.id)}
                  className={cn(
                    "flex flex-col items-start rounded-xl border p-4 text-left transition-all",
                    selected
                      ? "border-primary bg-primary/8 text-foreground ring-1 ring-primary"
                      : "border-border bg-card hover:border-primary/40 hover:bg-accent/40 text-muted-foreground",
                  )}
                >
                  <span className="font-semibold text-sm text-foreground">{item.label}</span>
                  <span className="text-xs text-muted-foreground mt-1">{item.description}</span>
                </button>
              );
            })}
          </CardContent>
        </Card>
      )}

      {/* ── Step 2: Role ────────────────────────────────────────── */}
      {step === 2 && (
        <Card>
          <CardHeader>
            <CardTitle>What role are you targeting?</CardTitle>
            <CardDescription>
              The interviewer will customize questions specific to this role.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-2 sm:grid-cols-2">
              {roles.concat("Custom").map((item) => {
                const selected = targetRole === item;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setTargetRole(item)}
                    className={cn(
                      "rounded-lg border px-3.5 py-2.5 text-left text-sm font-medium transition-all",
                      selected
                        ? "border-primary bg-primary/8 text-foreground ring-1 ring-primary font-semibold"
                        : "border-border hover:border-primary/40 hover:bg-accent/40 text-muted-foreground",
                    )}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
            {targetRole === "Custom" && (
              <div className="space-y-1.5 pt-2">
                <Label htmlFor="custom-role">Enter custom role</Label>
                <Input
                  id="custom-role"
                  placeholder="e.g. Solutions Architect, QA Lead…"
                  value={customRole}
                  onChange={(e) => setCustomRole(e.target.value)}
                  autoFocus
                />
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* ── Step 3: Experience ──────────────────────────────────── */}
      {step === 3 && (
        <Card>
          <CardHeader>
            <CardTitle>Experience level</CardTitle>
            <CardDescription>
              Sets the baseline depth and complexity of the questions.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2 sm:grid-cols-2">
            {levels.map((item) => {
              const selected = experienceLevel === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setExperienceLevel(item.id)}
                  className={cn(
                    "flex flex-col items-start rounded-xl border p-4 text-left transition-all",
                    selected
                      ? "border-primary bg-primary/8 text-foreground ring-1 ring-primary"
                      : "border-border hover:border-primary/40 hover:bg-accent/40 text-muted-foreground",
                  )}
                >
                  <span className="font-semibold text-sm text-foreground">{item.label}</span>
                  <span className="text-xs text-muted-foreground mt-0.5">{item.exp}</span>
                </button>
              );
            })}
          </CardContent>
        </Card>
      )}

      {/* ── Step 4: Resume ──────────────────────────────────────── */}
      {step === 4 && (
        <Card>
          <CardHeader>
            <CardTitle>Upload your resume (optional)</CardTitle>
            <CardDescription>
              The interviewer will reference your actual projects, skills, and work history.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-border p-8 transition hover:border-primary/50 hover:bg-accent/20">
              <Upload className="size-8 text-muted-foreground mb-2" />
              <p className="text-sm font-medium">Click to upload or drag and drop</p>
              <p className="text-xs text-muted-foreground mt-0.5">PDF or DOCX (max 10MB)</p>
              <input
                type="file"
                className="hidden"
                accept=".pdf,.docx,.txt"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void uploadResume(file);
                }}
              />
            </label>

            {resumeLoading && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
                Parsing resume…
              </div>
            )}

            {resume && (
              <div className="rounded-xl border border-border bg-card/60 p-4 space-y-2">
                <p className="text-sm font-semibold text-foreground">
                  {resume.extracted?.name ?? resume.filename}
                </p>
                {(resume.extracted?.skills ?? []).length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {(resume.extracted?.skills ?? []).map((s) => (
                      <Badge key={s} variant="secondary" className="text-xs">
                        {s}
                      </Badge>
                    ))}
                  </div>
                )}
                <p className="text-xs text-muted-foreground line-clamp-3">
                  {resume.extracted?.preview ?? resume.raw_text.slice(0, 300)}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* ── Step 5: JD ──────────────────────────────────────────── */}
      {step === 5 && (
        <Card>
          <CardHeader>
            <CardTitle>Paste job description (optional)</CardTitle>
            <CardDescription>
              Aligns questions directly with the role requirements you're interviewing for.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Textarea
              rows={7}
              placeholder="Paste the requirements, responsibilities, or entire job post here…"
              value={jobText}
              onChange={(e) => setJobText(e.target.value)}
              className="resize-none"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={analyzeJob}
              disabled={jobText.length < 20 || jobLoading}
            >
              {jobLoading ? (
                <>
                  <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                  Analyzing…
                </>
              ) : (
                <>
                  <Sparkles className="mr-1.5 size-3.5" />
                  Extract key skills
                </>
              )}
            </Button>
            {job && (job.extracted?.required_skills ?? []).length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-muted-foreground">Detected skills:</p>
                <div className="flex flex-wrap gap-1">
                  {(job.extracted?.required_skills ?? []).map((s) => (
                    <Badge key={s} variant="secondary" className="text-xs">
                      {s}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* ── Step 6: Settings ────────────────────────────────────── */}
      {step === 6 && (
        <Card>
          <CardHeader>
            <CardTitle>Session settings</CardTitle>
            <CardDescription>Fine-tune the interview duration, difficulty, and tone.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Duration */}
            <div className="space-y-2">
              <Label>Duration</Label>
              <div className="grid grid-cols-3 gap-2">
                {[15, 30, 45].map((val) => (
                  <Button
                    key={val}
                    type="button"
                    variant={duration === val ? "default" : "outline"}
                    onClick={() => setDuration(val)}
                  >
                    {val} min
                  </Button>
                ))}
              </div>
            </div>

            {/* Questions count */}
            <div className="space-y-2">
              <Label htmlFor="num-q">Number of questions ({numQuestions})</Label>
              <input
                id="num-q"
                type="range"
                min={3}
                max={15}
                value={numQuestions}
                onChange={(e) => setNumQuestions(Number(e.target.value))}
                className="w-full accent-primary"
              />
              <div className="flex justify-between text-[11px] text-muted-foreground">
                <span>3 questions</span>
                <span>15 questions</span>
              </div>
            </div>

            {/* Difficulty */}
            <div className="space-y-2">
              <Label>Difficulty</Label>
              <div className="grid grid-cols-4 gap-1.5">
                {["easy", "medium", "hard", "adaptive"].map((val) => (
                  <Button
                    key={val}
                    type="button"
                    size="sm"
                    variant={difficulty === val ? "default" : "outline"}
                    onClick={() => setDifficulty(val)}
                    className="capitalize text-xs"
                  >
                    {val}
                  </Button>
                ))}
              </div>
            </div>

            {/* Style */}
            <div className="space-y-2">
              <Label>Interviewer style</Label>
              <div className="grid grid-cols-4 gap-1.5">
                {["professional", "friendly", "strict", "technical"].map((val) => (
                  <Button
                    key={val}
                    type="button"
                    size="sm"
                    variant={style === val ? "default" : "outline"}
                    onClick={() => setStyle(val)}
                    className="capitalize text-xs"
                  >
                    {val}
                  </Button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Navigation buttons */}
      <div className="flex items-center justify-between pt-2">
        <Button
          type="button"
          variant="outline"
          disabled={step === 1}
          onClick={() => setStep((v) => v - 1)}
          className="gap-1.5"
        >
          <ChevronLeft className="size-4" />
          Back
        </Button>

        {step < 6 ? (
          <Button type="button" onClick={() => setStep((v) => v + 1)} className="gap-1.5">
            Next
            <ChevronRight className="size-4" />
          </Button>
        ) : (
          <Button
            type="button"
            onClick={create}
            disabled={pending || !role}
            className="gap-1.5 shadow-sm shadow-primary/20"
          >
            {pending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Preparing session…
              </>
            ) : (
              <>
                Start interview
                <ChevronRight className="size-4" />
              </>
            )}
          </Button>
        )}
      </div>
    </div>
  );
}
