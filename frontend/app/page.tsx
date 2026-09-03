import Link from "next/link";
import {
  AudioLines,
  ArrowRight,
  Mic,
  FileText,
  BarChart3,
  BrainCircuit,
  ShieldCheck,
  Zap,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";

/* ── Tiny sub-components ────────────────────────────────────── */

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/8 px-3 py-1 text-xs font-medium text-primary">
      {children}
    </span>
  );
}

function FeatureCard({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
}) {
  return (
    <div className="group relative flex flex-col gap-3 rounded-2xl border border-border bg-card p-6 transition-all duration-200 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5">
      <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary/15">
        <Icon className="size-5" strokeWidth={1.8} />
      </span>
      <h3 className="text-base font-semibold leading-tight">{title}</h3>
      <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
    </div>
  );
}

function Step({
  number,
  title,
  description,
}: {
  number: string;
  title: string;
  description: string;
}) {
  return (
    <div className="flex gap-5">
      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
        {number}
      </span>
      <div>
        <h3 className="font-semibold leading-tight">{title}</h3>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}

/* ── Page ───────────────────────────────────────────────────── */

const features = [
  {
    icon: Mic,
    title: "Real-time voice interviews",
    description:
      "Speak naturally with a lifelike AI interviewer over WebRTC. No typing, no lag — just a genuine back-and-forth conversation.",
  },
  {
    icon: BrainCircuit,
    title: "Adaptive questioning",
    description:
      "Questions adjust in real time based on your answers. If you ace a topic, the interviewer digs deeper. If you struggle, it offers follow-up support.",
  },
  {
    icon: FileText,
    title: "Resume & JD aware",
    description:
      "Upload your resume and paste the job description. The interviewer references both to ask targeted, role-specific questions.",
  },
  {
    icon: BarChart3,
    title: "Detailed score reports",
    description:
      "After each session you get a structured scorecard — overall score, per-topic breakdowns, and written feedback on what to improve.",
  },
  {
    icon: Zap,
    title: "Multiple interview modes",
    description:
      "Technical, behavioral, system design, HR, coding, sales — pick the format that matches your real interview, or mix a custom one.",
  },
  {
    icon: ShieldCheck,
    title: "Private by design",
    description:
      "Your transcripts and documents are stored only in your account. Nothing is used to train models or shared with third parties.",
  },
];

const steps = [
  {
    number: "1",
    title: "Create an interview",
    description:
      "Choose the interview type, your target role, and experience level. Optionally upload your resume and the job description for a fully personalised session.",
  },
  {
    number: "2",
    title: "Join the voice room",
    description:
      "Connect your microphone and start talking. The AI interviewer greets you, sets context, and begins asking questions — just like a real recruiter would.",
  },
  {
    number: "3",
    title: "Answer naturally",
    description:
      "Speak as you would in an actual interview. The AI listens, follows up, and keeps the conversation flowing without interrupting your train of thought.",
  },
  {
    number: "4",
    title: "Review your report",
    description:
      "When the session ends, your full transcript is evaluated automatically. You receive a score card, topic-by-topic feedback, and concrete improvement tips.",
  },
];

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      {/* ── Nav ────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm shadow-primary/30">
              <AudioLines className="size-4" strokeWidth={2} />
            </span>
            <span className="text-sm font-semibold tracking-tight">Interview Coach</span>
          </Link>
          <nav className="flex items-center gap-1">
            <Link href="/login">
              <Button variant="ghost" size="sm">
                Log in
              </Button>
            </Link>
            <Link href="/signup">
              <Button size="sm" className="shadow-sm shadow-primary/20">
                Get started
                <ArrowRight className="ml-1 size-3.5" />
              </Button>
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* ── Hero ──────────────────────────────────────────────── */}
        <section className="relative overflow-hidden border-b border-border/60 bg-gradient-to-b from-background via-background to-accent/20 px-4 py-20 text-center sm:px-6 sm:py-28">
          {/* Background glow */}
          <div
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 h-[600px] w-[600px] rounded-full bg-primary/10 blur-3xl"
          />
          <div className="noise-overlay absolute inset-0" aria-hidden />

          <div className="relative mx-auto max-w-3xl space-y-6">
            <Badge>
              <span className="size-1.5 rounded-full bg-primary" />
              Powered by real-time voice AI
            </Badge>

            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
              Practice interviews that{" "}
              <span className="relative whitespace-nowrap">
                <span className="relative z-10 text-primary">feel real</span>
                {/* underline squiggle */}
                <svg
                  aria-hidden
                  viewBox="0 0 418 42"
                  className="absolute -bottom-2 left-0 h-[0.55em] w-full fill-primary/25"
                  preserveAspectRatio="none"
                >
                  <path d="M203.371.916c-26.013-2.078-76.686 1.963-124.73 9.946L67.3 12.749C35.421 18.062 18.2 21.766 6.004 25.934 1.244 27.561.828 27.578.322 28.74c-.635 1.658.859 3.499 5.548 7.309l19.47 15.825c2.430 1.978 2.430 3.954 0 5.932L5.87 73.686c-4.689 3.810-6.183 5.650-5.548 7.309.506 1.162.922 1.179 5.682 2.806 12.196 4.168 29.417 7.872 61.296 13.185l11.341 1.887c48.044 7.983 98.717 12.024 124.730 9.946 26.014 2.078 76.687-1.963 124.731-9.946l11.341-1.887c31.879-5.313 49.100-9.017 61.296-13.185 4.760-1.627 5.176-1.644 5.682-2.806.635-1.659-.859-3.499-5.548-7.309L375.558 57.773c-2.430-1.978-2.430-3.954 0-5.932l19.470-15.825c4.689-3.810 6.183-5.651 5.548-7.309-.506-1.162-.922-1.178-5.682-2.806-12.196-4.168-29.417-7.872-61.296-13.185l-11.341-1.887C273.213 2.879 222.540-1.162 196.527.916L203.371.916Z" />
                </svg>
              </span>
            </h1>

            <p className="mx-auto max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Talk through your next technical, behavioral, or system design interview with an AI
              coach that listens, follows up, and gives you a detailed score report afterwards.
            </p>

            <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
              <Link href="/signup">
                <Button size="lg" className="gap-2 px-6 shadow-md shadow-primary/20">
                  Start practicing for free
                  <ArrowRight className="size-4" />
                </Button>
              </Link>
              <Link href="/login">
                <Button size="lg" variant="outline" className="gap-2 px-6">
                  Log in to continue
                </Button>
              </Link>
            </div>

            <p className="text-xs text-muted-foreground">
              No credit card required · Free tier available
            </p>
          </div>
        </section>

        {/* ── Features ──────────────────────────────────────────── */}
        <section className="px-4 py-20 sm:px-6">
          <div className="mx-auto max-w-6xl space-y-10">
            <div className="space-y-3 text-center">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Everything you need to nail your next interview
              </h2>
              <p className="mx-auto max-w-md text-sm leading-relaxed text-muted-foreground">
                Built around a voice-first AI pipeline so practice sessions feel as close to the
                real thing as possible.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((f) => (
                <FeatureCard key={f.title} icon={f.icon} title={f.title} description={f.description} />
              ))}
            </div>
          </div>
        </section>

        {/* ── How it works ──────────────────────────────────────── */}
        <section className="border-t border-border/60 bg-accent/10 px-4 py-20 sm:px-6">
          <div className="mx-auto max-w-6xl">
            <div className="grid gap-14 lg:grid-cols-2 lg:items-center lg:gap-20">
              {/* Copy */}
              <div className="space-y-10">
                <div className="space-y-3">
                  <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                    From setup to feedback in minutes
                  </h2>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    No lengthy onboarding. Pick your interview type, connect your mic, and you're
                    talking to the AI in under two minutes.
                  </p>
                </div>
                <div className="space-y-8">
                  {steps.map((s) => (
                    <Step key={s.number} number={s.number} title={s.title} description={s.description} />
                  ))}
                </div>
                <Link href="/signup">
                  <Button className="gap-1.5 shadow-sm shadow-primary/20">
                    Try a free session
                    <ChevronRight className="size-4" />
                  </Button>
                </Link>
              </div>

              {/* Visual placeholder — score card mockup */}
              <div className="rounded-2xl border border-border bg-card p-6 shadow-xl shadow-black/5">
                <p className="mb-4 text-xs font-medium uppercase tracking-widest text-muted-foreground">
                  Sample score report
                </p>
                <div className="mb-4 flex items-end justify-between">
                  <div>
                    <p className="text-4xl font-bold tabular-nums text-foreground">84%</p>
                    <p className="text-sm text-muted-foreground">Overall score</p>
                  </div>
                  <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    Strong
                  </span>
                </div>
                <div className="space-y-3">
                  {[
                    { label: "Technical accuracy", score: 88, color: "bg-primary" },
                    { label: "Communication", score: 81, color: "bg-primary" },
                    { label: "Problem solving", score: 79, color: "bg-primary" },
                    { label: "Behavioral fit", score: 91, color: "bg-primary" },
                  ].map((item) => (
                    <div key={item.label} className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">{item.label}</span>
                        <span className="font-medium tabular-nums">{item.score}%</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className={`h-full rounded-full ${item.color}`}
                          style={{ width: `${item.score}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-5 rounded-xl border border-border bg-muted/40 p-3 text-xs leading-relaxed text-muted-foreground">
                  <span className="font-medium text-foreground">Feedback: </span>
                  Your behavioral answers were strong — concrete examples with clear outcomes. Work
                  on pacing during system design: take a moment to confirm scope before jumping to
                  solutions.
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── CTA ───────────────────────────────────────────────── */}
        <section className="border-t border-border/60 px-4 py-20 sm:px-6">
          <div className="mx-auto max-w-2xl space-y-6 text-center">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Land the offer with confident answers
            </h2>
            <p className="text-base leading-relaxed text-muted-foreground">
              The more you practice, the more natural it feels. Start with a free session today —
              no setup, no credit card.
            </p>
            <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
              <Link href="/signup">
                <Button size="lg" className="gap-2 px-8 shadow-md shadow-primary/20">
                  Create free account
                  <ArrowRight className="size-4" />
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* ── Footer ────────────────────────────────────────────── */}
      <footer className="border-t border-border/60 px-4 py-8 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 sm:flex-row">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex size-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <AudioLines className="size-3" />
            </span>
            <span className="text-sm font-medium">Interview Coach</span>
          </Link>
          <p className="text-xs text-muted-foreground">
            Built with Next.js · FastAPI · LiveKit · Groq
          </p>
          <div className="flex gap-4 text-xs text-muted-foreground">
            <Link href="/login" className="hover:text-foreground transition-colors">
              Log in
            </Link>
            <Link href="/signup" className="hover:text-foreground transition-colors">
              Sign up
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
