"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AudioLines, ArrowRight, Mic, FileText, Brain, LineChart, Shield, Sparkles, Workflow } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { authApi } from "@/services/api";
import { useAuth } from "@/hooks/use-auth";

const features = [
  { title: "Real-Time Voice Interviews", description: "Speak naturally with a LiveKit-powered AI interviewer.", icon: Mic },
  { title: "Adaptive AI Questions", description: "Follow-ups change based on the quality of your answers.", icon: Brain },
  { title: "Resume-Aware Interviewing", description: "Questions are grounded in your actual experience.", icon: FileText },
  { title: "Job Description Analysis", description: "The interview focuses on the skills the role actually needs.", icon: Workflow },
  { title: "AI Performance Evaluation", description: "Structured scoring for technical depth, communication, and more.", icon: Shield },
  { title: "Personalized Coaching", description: "Retry weak questions and get targeted improvement guidance.", icon: Sparkles },
  { title: "Interview Analytics", description: "Track progress across interviews, topics, and skills.", icon: LineChart },
];

const steps = [
  "Upload your resume",
  "Add the job description",
  "Start the interview",
  "Talk naturally with the AI",
  "Receive your performance report",
];

const tech = ["LiveKit", "FastAPI", "Next.js", "PostgreSQL", "LLM", "Speech AI", "RAG"];

export default function LandingPage() {
  const router = useRouter();
  const { setUser } = useAuth();

  async function startDemo() {
    const result = await authApi.demo();
    authApi.persist(result.access_token);
    setUser(result.user);
    router.push("/dashboard");
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_rgba(255,255,255,0.06),_transparent_55%)]">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <Link href="/" className="flex items-center gap-2 text-sm font-medium">
          <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <AudioLines className="size-4" />
          </span>
          AI Interview Coach
        </Link>
        <nav className="flex items-center gap-3 text-sm">
          <Link href="/technology" className="text-muted-foreground hover:text-foreground">
            Technology
          </Link>
          <Link href="/login" className="text-muted-foreground hover:text-foreground">
            Log in
          </Link>
          <Button render={<Link href="/signup" />}>Start Interview</Button>
        </nav>
      </header>

      <section className="mx-auto max-w-4xl px-6 pb-20 pt-10 text-center">
        <Badge variant="secondary" className="mb-6">
          Real-time voice AI · LiveKit · Adaptive agents
        </Badge>
        <h1 className="text-balance text-5xl font-semibold tracking-tight md:text-6xl">
          AI-Powered Real-Time Interview Coach
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-pretty text-lg text-muted-foreground">
          Practice realistic interviews with an AI interviewer that adapts to your experience, job
          description, and performance.
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Button size="lg" render={<Link href="/signup" />}>
            Start Interview
            <ArrowRight />
          </Button>
          <Button size="lg" variant="outline" onClick={startDemo}>
            View Demo
          </Button>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-4 px-6 pb-20 md:grid-cols-2 lg:grid-cols-3">
        {features.map((feature) => (
          <Card key={feature.title} className="border-border/80 bg-card/60">
            <CardHeader>
              <feature.icon className="mb-2 size-5 text-muted-foreground" />
              <CardTitle className="text-base">{feature.title}</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">{feature.description}</CardContent>
          </Card>
        ))}
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-20">
        <h2 className="mb-6 text-2xl font-semibold">How it works</h2>
        <div className="grid gap-3 md:grid-cols-5">
          {steps.map((step, index) => (
            <div key={step} className="rounded-xl border border-border bg-card/50 p-4">
              <p className="mb-2 text-xs text-muted-foreground">0{index + 1}</p>
              <p className="text-sm">{step}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-24">
        <h2 className="mb-6 text-2xl font-semibold">Technology</h2>
        <div className="flex flex-wrap gap-2">
          {tech.map((item) => (
            <Badge key={item} variant="outline">
              {item}
            </Badge>
          ))}
        </div>
      </section>
    </div>
  );
}
