"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Github, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InfoModal } from "@/components/layout/info-modal";
import { ApiClient } from "@/lib/api";

export function Header() {
  const [signedIn, setSignedIn] = useState(false);
  const [modal, setModal] = useState<"docs" | "how" | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setSignedIn(ApiClient.hasSession());
  }, []);

  return (
    <>
      <header className="sticky top-0 z-40 w-full h-14 border-b border-[#1f1f22] bg-[#080809]/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          {/* Brand */}
          <Link href="/" className="flex items-center gap-2 group flex-shrink-0">
            <div className="w-4 h-4 rounded-[3px] border border-border-strong bg-text-primary flex items-center justify-center">
              <div className="w-1.5 h-1.5 bg-canvas rounded-[1px]" />
            </div>
            <span className="font-semibold text-[15px] tracking-tight text-white">
              void
            </span>
          </Link>

          {/* Center Nav Links */}
          <nav className="hidden md:flex items-center gap-6 text-[13px] text-[#8a8f98]">
            <button
              type="button"
              onClick={() => setModal("docs")}
              className="hover:text-white transition-colors"
            >
              Docs
            </button>
            <button
              type="button"
              onClick={() => setModal("how")}
              className="hover:text-white transition-colors"
            >
              How to Use
            </button>
            <a
              href="mailto:rijurajdatta8@gmail.com"
              className="hover:text-white transition-colors"
            >
              Contact
            </a>
          </nav>

          {/* Right Actions + Round GitHub Button */}
          <div className="flex items-center gap-2.5 flex-shrink-0">
            <a
              href="https://github.com/Rijurajx/void"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="VOID on GitHub"
              title="GitHub Repository"
              className="w-8 h-8 rounded-full border border-[#272729] bg-[#101011] hover:border-white/40 hover:text-white text-[#8a8f98] flex items-center justify-center transition-colors"
            >
              <Github className="w-4 h-4" />
            </a>

            {signedIn ? (
              <Link href="/dashboard">
                <Button
                  size="sm"
                  className="rounded-full bg-white text-[#080809] hover:bg-zinc-200 font-medium px-4 h-8 text-xs"
                >
                  Dashboard
                </Button>
              </Link>
            ) : (
              <>
                <Link href="/login" className="hidden sm:inline-flex">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-xs text-[#8a8f98] hover:text-white h-8 px-3"
                  >
                    Log in
                  </Button>
                </Link>
                <Link href="/register">
                  <Button
                    size="sm"
                    className="rounded-full bg-white text-[#080809] hover:bg-zinc-200 font-medium px-4 h-8 text-xs"
                  >
                    Get started
                  </Button>
                </Link>
              </>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden p-1.5 rounded-[6px] border border-[#272729] text-[#8a8f98] hover:text-white"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-b border-[#1f1f22] bg-[#0b0b0c] px-4 py-3 flex flex-col gap-2 text-xs text-[#8a8f98]">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setModal("docs");
              }}
              className="text-left py-1.5 hover:text-white"
            >
              Docs
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setModal("how");
              }}
              className="text-left py-1.5 hover:text-white"
            >
              How to Use
            </button>
            <a
              href="mailto:rijurajdatta8@gmail.com"
              onClick={() => setMobileMenuOpen(false)}
              className="py-1.5 hover:text-white"
            >
              Contact
            </a>
            {!signedIn && (
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 hover:text-white"
              >
                Log in
              </Link>
            )}
          </div>
        )}
      </header>

      {/* Docs Modal */}
      <InfoModal
        open={modal === "docs"}
        onClose={() => setModal(null)}
        title="VOID Documentation"
        subtitle="System Architecture · CapBAC Security · AI Ingestion · Scheduling"
      >
        <section className="space-y-1.5">
          <h3 className="text-xs font-semibold text-white">1. Stack &amp; Topology</h3>
          <p>
            VOID is built with <span className="text-white">Next.js 15</span> (React 19, TypeScript,
            Tailwind CSS), <span className="text-white">FastAPI</span> (Python 3.12, Async
            SQLAlchemy 2.0, Pydantic v2), and <span className="text-white">PostgreSQL 16</span>.
          </p>
        </section>

        <section className="space-y-1.5">
          <h3 className="text-xs font-semibold text-white">2. Zero-Trust CapBAC &amp; Multi-Tab Isolation</h3>
          <p>
            Every workspace action is gated by Capability-Based Access Control. Workspace{" "}
            <code className="px-1 py-0.5 rounded bg-[#18181b] text-white font-mono">member</code>{" "}
            accounts have zero implicit access to projects, tasks, or competitions until explicitly
            granted (<code className="font-mono text-white">viewer</code>,{" "}
            <code className="font-mono text-white">contributor</code>,{" "}
            <code className="font-mono text-white">editor</code>, or{" "}
            <code className="font-mono text-white">maintainer</code>). Linked hackathon projects
            automatically inherit permissions via DAG tracking.
          </p>
          <p>
            Browser tabs isolate auth tokens in{" "}
            <code className="font-mono text-white">sessionStorage</code> so you can test Owner and
            Member accounts simultaneously in separate tabs.
          </p>
        </section>

        <section className="space-y-1.5">
          <h3 className="text-xs font-semibold text-white">3. SSRF-Guarded AI Ingestion</h3>
          <p>
            URL ingestion validates schemes (<code className="font-mono text-white">http/https</code>),
            performs pre-flight DNS resolution, blocks loopback/private/metadata IP ranges across up
            to 3 redirects, and stages extracted facts as reviewable proposals before modifying any
            competition.
          </p>
        </section>

        <section className="space-y-1.5">
          <h3 className="text-xs font-semibold text-white">4. PostgreSQL Transactional Job Queue</h3>
          <p>
            Reminders and notifications run on PostgreSQL using{" "}
            <code className="font-mono text-white">SELECT ... FOR UPDATE SKIP LOCKED</code> with
            deterministic SHA-256 idempotency keys — zero Redis required.
          </p>
        </section>
      </InfoModal>

      {/* How to Use Modal */}
      <InfoModal
        open={modal === "how"}
        onClose={() => setModal(null)}
        title="How to Use VOID"
        subtitle="Practical step-by-step guide to every workspace capability"
      >
        <section className="space-y-1.5">
          <h3 className="text-xs font-semibold text-white">1. Workspaces, Email Invites &amp; Private IDs</h3>
          <p>
            Create a workspace after signing up. In <span className="text-white">Members &amp; Private IDs</span>,
            invite existing or new users via email link, or provision workspace-scoped Private Member
            credentials. Invited members start with zero visibility until you grant them access to
            specific Projects or Hackathons.
          </p>
        </section>

        <section className="space-y-1.5">
          <h3 className="text-xs font-semibold text-white">2. Projects, Markdown Docs &amp; Sticky Notes</h3>
          <p>
            Document every project with GitHub repo links, live deployments, demo videos, Figma
            links, tech stack, and auto-expanding Markdown editors with live Preview. At the bottom
            of any Project or Hackathon, any accessible member can pin color-coded{" "}
            <span className="text-white">Sticky Notes</span>; clicking a note expands it cleanly
            and only its creator can edit it.
          </p>
        </section>

        <section className="space-y-1.5">
          <h3 className="text-xs font-semibold text-white">3. Hackathons, Rounds &amp; URL Import</h3>
          <p>
            Track competitions manually or click <span className="text-white">Import URL / Text</span>{" "}
            to extract fields into a staged proposal. Add round-wise deadlines and link projects so
            team members inherit access cleanly. Capture immutable SHA-256{" "}
            <span className="text-white">Frozen Submission Snapshots</span> when you submit.
          </p>
        </section>

        <section className="space-y-1.5">
          <h3 className="text-xs font-semibold text-white">4. Tasks &amp; Member Progress</h3>
          <p>
            Every task must belong to a Project, a Hackathon, or both. Assign tasks to members (or
            yourself). Owners monitor progress via the expandable{" "}
            <span className="text-white">Member → Project/Hackathon → Task</span> hierarchy, while
            assignees update their own status (<span className="font-mono text-white">Not Started</span>,{" "}
            <span className="font-mono text-white">Started</span>,{" "}
            <span className="font-mono text-white">In Progress</span>,{" "}
            <span className="font-mono text-white">Done</span>) directly from Today &amp; Command or
            Tasks &amp; Issues.
          </p>
        </section>

        <section className="space-y-1.5">
          <h3 className="text-xs font-semibold text-white">5. Calendar, Urgency Pills &amp; Reminders</h3>
          <p>
            View all task, hackathon, and round deadlines in Month or Agenda view. Deadlines show{" "}
            <span className="text-semantic-danger">red (&lt;7d)</span>,{" "}
            <span className="text-semantic-warning">yellow (&lt;14d)</span>, and{" "}
            <span className="text-semantic-success">green (14d+)</span> pills. Click{" "}
            <span className="text-white">Set Reminder</span> to pick any accessible competition or
            round deadline and receive in-app notifications.
          </p>
        </section>

        <section className="space-y-1.5">
          <h3 className="text-xs font-semibold text-white">6. Void Agent &amp; Global Search (⌘K)</h3>
          <p>
            Open <span className="text-white">Void Agent</span> to chat freely or ground answers in
            your workspace using hierarchical <span className="text-white">Project ↔ Hackathon ↔ Task</span>{" "}
            RAG filters. Press <code className="font-mono text-white">⌘K</code> (or click the top
            search bar) anywhere to search across projects, competitions, tasks, events, and members
            with multi-select category pills.
          </p>
        </section>
      </InfoModal>
    </>
  );
}
