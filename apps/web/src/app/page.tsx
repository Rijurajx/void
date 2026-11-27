import Link from "next/link";
import { Header } from "@/components/layout/header";
import { HeroDemo } from "@/components/layout/hero-demo";
import { Button } from "@/components/ui/button";
import {
  FolderGit2,
  Trophy,
  GitPullRequest,
  Sparkles,
  ShieldCheck,
  Calendar,
  Layers,
  ArrowRight,
  Check,
} from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-canvas text-text-primary flex flex-col">
      <Header />

      <main className="flex-1">
        {/* Section 1: Hero */}
        <section className="pt-20 pb-16 px-6 max-w-6xl mx-auto text-center">
          {/* Announcement Capsule */}
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border-primary bg-surface-primary text-xs text-text-secondary mb-6 shadow-specular-top">
            <span className="w-1.5 h-1.5 rounded-full bg-semantic-accent" />
            <span>VOID 1.0 · Personal Project & Collaboration Operating System</span>
            <ArrowRight className="w-3 h-3 text-text-muted" />
          </div>

          {/* Headline */}
          <h1 className="text-4xl sm:text-6xl font-medium tracking-tightest leading-[1.08] text-text-primary max-w-3xl mx-auto mb-6">
            Everything you build. In one place.
          </h1>

          {/* Subtitle */}
          <p className="text-base sm:text-lg text-text-secondary max-w-2xl mx-auto mb-8 font-normal leading-relaxed">
            A unified workspace for personal software, startup research, hackathon competitions,
            operational tasks, and the people you build with.
          </p>

          {/* Action CTAs */}
          <div className="flex items-center justify-center gap-3 mb-16">
            <Link href="/register">
              <Button size="lg" className="gap-2">
                <span>Open your workspace</span>
                <span className="font-mono text-xs opacity-60">↵</span>
              </Button>
            </Link>
            <Link href="#features">
              <Button variant="secondary" size="lg">
                Explore capabilities
              </Button>
            </Link>
          </div>

          {/* Hero Live Product Demonstration Widget */}
          <HeroDemo />
        </section>

        {/* Section 2: A Single Source of Truth */}
        <section id="features" className="py-24 border-t border-border-subtle bg-surface-primary/50">
          <div className="max-w-6xl mx-auto px-6">
            <div className="max-w-2xl mb-16">
              <div className="text-xs font-mono uppercase tracking-wider text-text-muted mb-2">
                Zero Cognitive Fragmentation
              </div>
              <h2 className="text-3xl font-medium tracking-tighter text-text-primary mb-4">
                Engineered for high-output builders.
              </h2>
              <p className="text-text-secondary text-[15px] leading-relaxed">
                Eliminate the friction of switching between task boards, spreadsheet trackers, wikis, and messaging apps.
                VOID provides an authoritative single source of truth across your entire engineering journey.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-6 rounded-[12px] border border-border-primary bg-surface-primary shadow-specular-top">
                <FolderGit2 className="w-5 h-5 text-text-primary mb-4" />
                <h3 className="text-base font-medium text-text-primary mb-2">First-Class Projects</h3>
                <p className="text-xs text-text-secondary leading-relaxed">
                  Independent project entities with asset repositories, mathematical progress strategies, and tabbed workspaces.
                </p>
              </div>

              <div className="p-6 rounded-[12px] border border-border-primary bg-surface-primary shadow-specular-top">
                <Trophy className="w-5 h-5 text-text-primary mb-4" />
                <h3 className="text-base font-medium text-text-primary mb-2">Hackathons & Competitions</h3>
                <p className="text-xs text-text-secondary leading-relaxed">
                  Multi-phase competition rounds, tracks, problem statements, and immutable frozen submission snapshots.
                </p>
              </div>

              <div className="p-6 rounded-[12px] border border-border-primary bg-surface-primary shadow-specular-top">
                <GitPullRequest className="w-5 h-5 text-text-primary mb-4" />
                <h3 className="text-base font-medium text-text-primary mb-2">Git-Inspired Branching</h3>
                <p className="text-xs text-text-secondary leading-relaxed">
                  Iterate on architecture specs, pitch decks, and schemas on private branches. Review with 3-way visual diffs.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 5: AI Ingestion */}
        <section className="py-24 border-t border-border-subtle bg-canvas">
          <div className="max-w-6xl mx-auto px-6 grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
            <div>
              <div className="text-xs font-mono uppercase tracking-wider text-text-muted mb-2">
                Operational Intelligence
              </div>
              <h2 className="text-3xl font-medium tracking-tighter text-text-primary mb-4">
                Research becomes structure.
              </h2>
              <p className="text-text-secondary text-[15px] leading-relaxed mb-6">
                Paste any competition URL. The SSRF-hardened AI engine extracts judging rubrics, tracks, deadlines, and rules,
                stages them as an editable proposal diff, and records verifiable source provenance.
              </p>
              <div className="space-y-2 text-xs font-mono text-text-secondary">
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-semantic-success" />
                  <span>Timezone normalized to UTC with local conversion</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-semantic-success" />
                  <span>Human-in-the-loop: Zero unapproved database writes</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-semantic-success" />
                  <span>Exact source URL and quote evidence preserved</span>
                </div>
              </div>
            </div>

            <div className="p-5 rounded-[12px] border border-border-primary bg-surface-primary shadow-elevation-modal font-mono text-xs">
              <div className="flex items-center justify-between pb-3 border-b border-border-subtle text-text-muted">
                <span>Extraction Audit Trail</span>
                <span className="text-semantic-success">Confidence: 98%</span>
              </div>
              <div className="py-3 space-y-2 text-text-secondary">
                <div>
                  <span className="text-text-muted">Target: </span>
                  <span className="text-text-primary">NASA Space Apps 2026</span>
                </div>
                <div>
                  <span className="text-text-muted">Submission Deadline: </span>
                  <span className="text-semantic-warning">Oct 06, 23:59 UTC</span>
                </div>
                <div>
                  <span className="text-text-muted">Selected Track: </span>
                  <span className="text-text-primary">Earth Action & Observation</span>
                </div>
              </div>
              <div className="pt-3 border-t border-border-subtle flex justify-end">
                <Button size="sm" variant="secondary">
                  Approve staged proposal
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Section 6: Private Identities */}
        <section className="py-24 border-t border-border-subtle bg-surface-primary/30">
          <div className="max-w-6xl mx-auto px-6 text-center max-w-3xl">
            <ShieldCheck className="w-8 h-8 text-text-primary mx-auto mb-4" />
            <h2 className="text-3xl font-medium tracking-tighter text-text-primary mb-4">
              Collaborate without compromise.
            </h2>
            <p className="text-text-secondary text-[15px] leading-relaxed mb-8">
              Invite teammates into isolated projects using Workspace-Scoped Private Identities.
              They receive dedicated credentials with capability-based permissions—without discovering your private startup ideas or personal notes.
            </p>
            <Link href="/register">
              <Button size="md" variant="primary">
                Provision a private workspace
              </Button>
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border-subtle py-10 px-6 bg-canvas text-xs text-text-muted">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-bold text-text-primary">void</span>
            <span>· Built with Linear-grade craftsmanship for engineers</span>
          </div>
          <div className="flex gap-6">
            <Link href="#features" className="hover:text-text-secondary">Documentation</Link>
            <Link href="#method" className="hover:text-text-secondary">Architecture</Link>
            <Link href="https://supabase.com" target="_blank" className="hover:text-text-secondary">PostgreSQL by Supabase</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
