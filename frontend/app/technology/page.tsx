import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const stack = [
  { label: "Real-Time Communication", value: "LiveKit", description: "WebRTC-based real-time audio/video with sub-second latency" },
  { label: "AI Agent Framework", value: "LiveKit Agents", description: "Voice pipeline: STT -> LLM -> TTS with adaptive turn detection" },
  { label: "Speech Recognition", value: "OpenAI Whisper", description: "Real-time speech-to-text transcription" },
  { label: "Voice Generation", value: "OpenAI TTS", description: "Natural text-to-speech with multiple voice options" },
  { label: "Language Model", value: "GPT-4o-mini", description: "Dynamic question generation, follow-ups, and evaluation" },
  { label: "Backend API", value: "FastAPI", description: "Async Python API with Pydantic validation" },
  { label: "Database", value: "PostgreSQL 16", description: "Relational data with pgvector for semantic search" },
  { label: "Vector Search", value: "pgvector", description: "RAG pipeline for resume and job description grounding" },
  { label: "Frontend", value: "Next.js + TypeScript", description: "React App Router with shadcn/ui components" },
  { label: "Styling", value: "Tailwind CSS v4", description: "Utility-first CSS with dark/light theme support" },
];

const flow = [
  { step: "1", title: "Upload Resume", desc: "PDF/DOCX parsed, text chunked, embeddings stored in pgvector" },
  { step: "2", title: "Analyze Job Description", desc: "Skills extracted, relevant topics identified" },
  { step: "3", title: "Interview Plan", desc: "LLM generates personalized topic/skill plan" },
  { step: "4", title: "Live Voice Interview", desc: "LiveKit room: candidate mic -> STT -> LLM -> TTS -> speaker" },
  { step: "5", title: "Adaptive Questioning", desc: "Follow-ups adjust based on answer quality" },
  { step: "6", title: "AI Evaluation", desc: "Structured scoring across technical, communication, problem-solving" },
  { step: "7", title: "Performance Report", desc: "Detailed breakdown with topic scores, strengths, recommendations" },
  { step: "8", title: "Coaching Mode", desc: "Retry weak questions with targeted feedback" },
];

export default function TechnologyPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-10 px-6 py-16">
      <div>
        <Link href="/" className="text-sm text-muted-foreground hover:text-foreground">
          Back
        </Link>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight">Architecture</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          AI Interview Coach is a production-style real-time voice interview platform.
          The voice pipeline runs: Candidate microphone → LiveKit → Speech-to-Text → AI Interview Agent → LLM → Text-to-Speech → LiveKit → Candidate.
        </p>
      </div>

      <div>
        <h2 className="mb-4 text-xl font-semibold">How It Works</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {flow.map((item) => (
            <div key={item.step} className="flex gap-3 rounded-xl border border-border/80 bg-card/60 p-4">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-sm font-semibold text-primary">
                {item.step}
              </span>
              <div>
                <p className="font-medium">{item.title}</p>
                <p className="text-sm text-muted-foreground">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h2 className="mb-4 text-xl font-semibold">Technology Stack</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {stack.map((item) => (
            <Card key={item.label} className="border-border/80 bg-card/60">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground">{item.label}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="font-medium">{item.value}</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div>
        <h2 className="mb-4 text-xl font-semibold">Key Features</h2>
        <div className="flex flex-wrap gap-2">
          {["Real-Time AI", "Voice AI", "LiveKit", "LLM Agents", "Speech-to-Text", "Text-to-Speech", "RAG", "Document Processing", "Adaptive AI", "AI Evaluation", "Analytics", "Coaching"].map((tag) => (
            <Badge key={tag} variant="outline">{tag}</Badge>
          ))}
        </div>
      </div>
    </div>
  );
}
