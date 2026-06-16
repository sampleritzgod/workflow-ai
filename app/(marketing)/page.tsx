import Link from "next/link";
import { ArrowRight, Calendar, Keyboard, Sparkles, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-2 font-semibold">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Zap className="h-4 w-4" />
            </div>
            FlowMail AI
          </div>
          <Button render={<Link href="/login" />}>Get Started</Button>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-6 py-24 text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-muted px-3 py-1 text-xs text-muted-foreground">
            <Sparkles className="h-3 w-3" />
            AI-powered email & calendar
          </div>
          <h1 className="mx-auto max-w-3xl text-5xl font-bold tracking-tight">
            Email at the speed of thought
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg text-muted-foreground">
            FlowMail AI is a Superhuman-style productivity app with an AI priority inbox,
            natural language scheduling, and keyboard-first workflows.
          </p>
          <div className="mt-10 flex items-center justify-center gap-4">
            <Button size="lg" render={<Link href="/login" />}>
              Start for free
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </section>

        <section className="border-t border-border bg-muted/30 py-20">
          <div className="mx-auto grid max-w-6xl gap-8 px-6 md:grid-cols-3">
            {[
              {
                icon: Sparkles,
                title: "AI Priority Inbox",
                description:
                  "Emails ranked by urgency, sender importance, and intent — so you always know what matters.",
              },
              {
                icon: Calendar,
                title: "Natural Language Events",
                description:
                  'Type "Lunch with Alex tomorrow at noon" and FlowMail creates the calendar event.',
              },
              {
                icon: Keyboard,
                title: "Keyboard Shortcuts",
                description:
                  "Blazing fast navigation with j/k, archive, reply, and a full command palette.",
              },
            ].map(({ icon: Icon, title, description }) => (
              <div key={title} className="rounded-xl border border-border bg-card p-6">
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-semibold">{title}</h3>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{description}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
