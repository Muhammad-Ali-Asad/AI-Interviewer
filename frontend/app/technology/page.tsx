import Link from "next/link";
import { ArrowLeft, Cpu, Database, Globe, Mic, Radio, Shield, Sparkles, Terminal, Volume2, Zap } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const stackCategories = [
  {
    title: "Real-Time Voice Pipeline",
    icon: Radio,
    items: [
      {
        name: "LiveKit WebRTC",
        description: "Sub-second bidirectional audio streaming, room orchestration, and WebRTC transport.",
        badge: "Transport",
      },
      {
        name: "LiveKit Agents",
        description: "Real-time orchestrator coordinating STT, LLM reasoning, and TTS with voice activity detection.",
        badge: "Agent Worker",
      },
      {
        name: "Groq Whisper (v3-turbo)",
        description: "Ultra low-latency speech recognition transcribing candidate audio in real time.",
        badge: "STT",
      },
      {
        name: "Microsoft edge-tts / OpenAI TTS",
        description: "Natural-sounding neural voice synthesis streaming dynamic interviewer responses.",
        badge: "TTS",
      },
    ],
  },
  {
    title: "Intelligence & Reasoning",
    icon: Cpu,
    items: [
      {
        name: "Groq / OpenAI (GPT-OSS-120B / GPT-4o-mini)",
        description: "Adaptive interview question generation, follow-up probe questions, and post-session evaluation.",
        badge: "LLM",
      },
      {
        name: "pgvector Semantic Search",
        description: "1536-dimensional vector store indexing candidate resume accomplishments & job descriptions.",
        badge: "RAG",
      },
    ],
  },
  {
    title: "Backend & Data Tier",
    icon: Database,
    items: [
      {
        name: "FastAPI & Python 3.11+",
        description: "Asynchronous REST APIs, SQLModel ORM, and JWT authentication.",
        badge: "API Server",
      },
      {
        name: "PostgreSQL on Supabase",
        description: "Scalable relational storage for user profiles, interview plans, transcripts, and evaluation reports.",
        badge: "Database",
      },
    ],
  },
  {
    title: "Modern Frontend Experience",
    icon: Globe,
    items: [
      {
        name: "Next.js 16 (App Router) & React 19",
        description: "Server components, client-side real-time audio rooms, and responsive dashboards.",
        badge: "Framework",
      },
      {
        name: "Tailwind CSS v4 & shadcn/ui",
        description: "Warm indigo OKLCH design system tokens, accessible dialogs, and smooth micro-interactions.",
        badge: "Design System",
      },
    ],
  },
];

const lifecycleSteps = [
  {
    step: "01",
    title: "Document Grounding & Extraction",
    description: "PDF/DOCX resumes and target job posts are parsed, tokenized, and embedded via pgvector for semantic retrieval.",
  },
  {
    step: "02",
    title: "Interview Plan Generation",
    description: "LLM generates a customized interview plan balancing role requirements, target seniority, and candidate history.",
  },
  {
    step: "03",
    title: "LiveKit Audio Room Join",
    description: "Candidate connects to LiveKit WebRTC room; the AI agent joins as an active audio participant.",
  },
  {
    step: "04",
    title: "Real-Time Conversational Loop",
    description: "Microphone stream → Groq Whisper STT → LLM prompt agent → Edge TTS → Candidate audio output.",
  },
  {
    step: "05",
    title: "Comprehensive Post-Evaluation",
    description: "Multi-dimensional scoring across technical depth, communication, and structured problem-solving.",
  },
];

export default function TechnologyPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Navigation */}
      <header className="border-b border-border/80 bg-background/80 backdrop-blur-md sticky top-0 z-30">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2 font-bold tracking-tight text-lg">
            <span className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground text-xs font-black">
              AI
            </span>
            <span>AI Interviewer</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/login">
              <Button variant="ghost" size="sm">
                Sign in
              </Button>
            </Link>
            <Link href="/signup">
              <Button size="sm" className="shadow-xs shadow-primary/20">
                Get started
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-16 px-6 py-12">
        {/* Hero Section */}
        <div className="space-y-4 text-center sm:text-left">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            Back to home
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="text-xs">
              System Architecture & Tech Stack
            </Badge>
            <span className="text-xs text-muted-foreground">Version 1.0</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            Real-Time AI Voice Interview Architecture
          </h1>
          <p className="max-w-2xl text-sm sm:text-base text-muted-foreground leading-relaxed">
            Engineered with a sub-second voice pipeline combining WebRTC streaming, fast speech-to-text,
            conversational LLM agents, and semantic document grounding.
          </p>
        </div>

        {/* Pipeline Diagram Card */}
        <Card className="border-primary/20 bg-linear-to-br from-primary/5 via-card to-card">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Sparkles className="size-4 text-primary" />
              <CardTitle className="text-base font-semibold">End-to-End Voice Lifecycle</CardTitle>
            </div>
            <CardDescription className="text-xs">
              How candidate audio travels through the inference and evaluation pipeline
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {lifecycleSteps.map((item) => (
                <div
                  key={item.step}
                  className="rounded-xl border border-border/80 bg-card p-4 space-y-2 shadow-2xs"
                >
                  <span className="text-xs font-mono font-bold text-primary">{item.step}</span>
                  <p className="text-sm font-semibold">{item.title}</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">{item.description}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Detailed Stack Breakdown */}
        <div className="space-y-8">
          <div>
            <h2 className="text-xl font-bold tracking-tight">Core Stack Breakdown</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Every tier optimized for minimal latency and developer ergonomics
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {stackCategories.map((cat) => (
              <Card key={cat.title} className="border-border/80">
                <CardHeader className="pb-3 border-b border-border/60">
                  <div className="flex items-center gap-2">
                    <cat.icon className="size-4 text-primary" />
                    <CardTitle className="text-base font-semibold">{cat.title}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="divide-y divide-border/60 p-0">
                  {cat.items.map((item) => (
                    <div key={item.name} className="p-4 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-foreground">{item.name}</span>
                        <Badge variant="outline" className="text-[10px] font-medium py-0 px-2">
                          {item.badge}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* CTA Banner */}
        <div className="rounded-2xl border border-primary/20 bg-linear-to-r from-primary/10 via-card to-primary/5 p-8 text-center sm:text-left flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="space-y-1">
            <h3 className="text-lg font-bold">Experience the voice agent in action</h3>
            <p className="text-xs text-muted-foreground">
              Create an account and run your first realistic mock interview in under 2 minutes.
            </p>
          </div>
          <Link href="/signup">
            <Button className="font-semibold shadow-sm shadow-primary/25">
              Start Free Practice
            </Button>
          </Link>
        </div>
      </main>
    </div>
  );
}
