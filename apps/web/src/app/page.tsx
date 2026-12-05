import Link from "next/link";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { HeroDemo } from "@/components/layout/hero-demo";
import { ArrowRight } from "lucide-react";

const CHANGELOG_ITEMS = [
  {
    date: "PHASE 08",
    title: "Remote MCP OAuth 2.1 server",
    summary:
      "Connect ChatGPT, Claude, and Cursor via PKCE (S256), DCR/CIMD discovery, scoped workspace tokens, and PAT compatibility.",
    active: true,
  },
  {
    date: "PHASE 07",
    title: "Multi-page Researches & Share Briefs",
    summary:
      "Google Docs-style paginated WYSIWYG canvas with Markdown auto-parsing and public or email-allowlisted shareable links.",
    active: false,
  },
  {
    date: "PHASE 06",
    title: "My Board, Frozen tags & alerts",
    summary:
      "macOS-style folder shortcuts for pinned items, ice-blue Frozen tags for submitted events, and dismissible conflict warnings.",
    active: false,
  },
  {
    date: "PHASE 05",
    title: "JSON Import, Copy & Go & Role Transfer",
    summary:
      "Structured JSON ingestion with private per-user LLM links, co-owner capability grants, and workspace ownership transfer.",
    active: false,
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#080809] text-white flex flex-col selection:bg-white selection:text-[#080809]">
      <Header />

      <main className="flex-1">
        {/* Section 1: Linear-style Left-Aligned Hero + Interactive Dashboard Replica */}
        <section className="pt-16 sm:pt-24 pb-20 px-4 sm:px-6 max-w-6xl mx-auto">
          <div className="max-w-3xl">
            <h1 className="text-4xl sm:text-5xl md:text-[56px] font-medium tracking-[-0.03em] leading-[1.06] text-white mb-5">
              The personal operating system for builders and teams
            </h1>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-12 sm:mb-14">
            <p className="text-sm sm:text-base text-[#8a8f98] max-w-xl leading-relaxed">
              Purpose-built for projects, hackathons, deadlines, and selective collaboration.
              Engineered for zero cognitive fragmentation.
            </p>
            <Link
              href="/register"
              className="inline-flex items-center gap-2 text-xs sm:text-[13px] font-medium text-white hover:text-zinc-300 transition-colors flex-shrink-0"
            >
              <span className="text-[#8a8f98]">New</span>
              <span>Void Agent</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#8a8f98]" />
            </Link>
          </div>

          {/* Interactive Replica of Our Actual VOID Dashboard */}
          <HeroDemo />
        </section>

        {/* Section 2: Statement + FIG 0.1 / FIG 0.2 / FIG 0.3 Wireframe Pillars */}
        <section id="capabilities" className="py-20 sm:py-28 border-t border-[#1f1f22] px-4 sm:px-6">
          <div className="max-w-6xl mx-auto">
            <h2 className="text-2xl sm:text-4xl font-medium tracking-[-0.025em] leading-[1.15] max-w-4xl mb-14 sm:mb-16">
              <span className="text-white">A unified command center. </span>
              <span className="text-[#6e727a]">
                Designed for solo founders and selective collaborators, VOID unifies projects,
                competitions, tasks, and context-aware AI in one monochromatic system.
              </span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 border-t border-[#1f1f22]">
              {/* FIG 0.1 */}
              <div className="py-8 md:pr-8 md:border-r border-b md:border-b-0 border-[#1f1f22] flex flex-col justify-between gap-8">
                <div className="text-[11px] font-mono text-[#6e727a]">FIG 0.1</div>
                <div className="h-36 flex items-center justify-center">
                  <svg viewBox="0 0 180 120" className="w-44 h-32 text-[#3a3b40]" fill="none">
                    <path d="M90 14L150 42L90 70L30 42Z" stroke="currentColor" strokeWidth="1.2" />
                    <path d="M30 56L90 84L150 56" stroke="currentColor" strokeWidth="1.2" />
                    <path d="M30 70L90 98L150 70" stroke="currentColor" strokeWidth="1.2" />
                    <circle cx="90" cy="42" r="14" stroke="#6e727a" strokeWidth="1" strokeDasharray="2 2" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-white mb-1.5">CapBAC isolation</h3>
                  <p className="text-xs text-[#8a8f98] leading-relaxed">
                    Invite workspace members or private identities with zero implicit leak. Grant
                    viewer, contributor, editor, or maintainer roles per project or hackathon.
                  </p>
                </div>
              </div>

              {/* FIG 0.2 */}
              <div className="py-8 md:px-8 md:border-r border-b md:border-b-0 border-[#1f1f22] flex flex-col justify-between gap-8">
                <div className="text-[11px] font-mono text-[#6e727a]">FIG 0.2</div>
                <div className="h-36 flex items-center justify-center">
                  <svg viewBox="0 0 180 120" className="w-44 h-32 text-[#3a3b40]" fill="none">
                    <rect x="44" y="24" width="38" height="38" rx="4" stroke="#6e727a" strokeWidth="1.2" />
                    <rect x="96" y="20" width="42" height="42" rx="4" stroke="currentColor" strokeWidth="1.2" />
                    <rect x="66" y="66" width="44" height="36" rx="4" stroke="currentColor" strokeWidth="1.2" />
                    <path d="M82 43H96M88 62V66" stroke="#6e727a" strokeWidth="1.2" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-white mb-1.5">Powered by Void Agent</h3>
                  <p className="text-xs text-[#8a8f98] leading-relaxed">
                    Scope conversations hierarchically across Tasks, Projects, and Hackathons with
                    CapBAC-filtered RAG or switch freely to pure Gemini chat.
                  </p>
                </div>
              </div>

              {/* FIG 0.3 */}
              <div className="py-8 md:pl-8 flex flex-col justify-between gap-8">
                <div className="text-[11px] font-mono text-[#6e727a]">FIG 0.3</div>
                <div className="h-36 flex items-center justify-center">
                  <svg viewBox="0 0 180 120" className="w-44 h-32 text-[#3a3b40]" fill="none">
                    <path d="M30 92H150" stroke="#6e727a" strokeWidth="1.2" />
                    <path d="M44 92V72M64 92V58M84 92V44M104 92V30M124 92V18" stroke="currentColor" strokeWidth="1.4" />
                    <circle cx="124" cy="18" r="3" fill="#ffffff" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-white mb-1.5">Built for execution</h3>
                  <p className="text-xs text-[#8a8f98] leading-relaxed">
                    Round-wise hackathon deadlines, 48-hour spike alerts, sticky-note ideation
                    boards, and Markdown documentation in one sub-second interface.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Asymmetric Split — Intake & AI Ingestion */}
        <section id="ingestion" className="py-20 sm:py-24 border-t border-[#1f1f22] px-4 sm:px-6">
          <div className="max-w-6xl mx-auto space-y-12">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              <div className="md:col-span-5">
                <h2 className="text-3xl sm:text-4xl font-medium tracking-[-0.025em] text-white leading-tight">
                  Intake and<br />ingestion
                </h2>
              </div>
              <div className="md:col-span-7 space-y-4">
                <p className="text-sm sm:text-base text-[#8a8f98] max-w-xl leading-relaxed">
                  Paste any hackathon URL or announcement text. VOID&apos;s SSRF-guarded pipeline
                  extracts deadlines, prize pools, tracks, and rounds into a staged diff proposal
                  for explicit review before committing.
                </p>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-white hover:text-zinc-300 transition-colors"
                >
                  <span>Try URL ingestion</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
              <div className="md:col-span-5 p-5 rounded-[12px] border border-[#272729] bg-[#101011] space-y-3">
                <div className="text-[11px] font-mono text-[#6e727a]">SOURCE · SSRF GUARDED</div>
                <div className="px-3 py-2 rounded-[6px] border border-[#272729] bg-[#080809] font-mono text-xs text-[#8a8f98] truncate">
                  https://devpost.com/hackathons/global-ai-2026
                </div>
                <div className="space-y-2 pt-2">
                  <div className="text-[11px] text-[#8a8f98]">
                    DNS pre-flight verified · 0 private IPs · Max 3 redirects
                  </div>
                </div>
              </div>

              <div className="md:col-span-7 p-5 rounded-[12px] border border-[#272729] bg-[#101011] space-y-3">
                <div className="flex items-center justify-between text-[11px] font-mono text-[#6e727a]">
                  <span>STAGED PROPOSAL DIFF</span>
                  <span className="text-semantic-success">3 facts ready</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="p-3 rounded-[8px] border border-[#1f1f22] bg-[#0b0b0c]">
                    <div className="text-[10px] font-mono text-[#6e727a] mb-1">PRIZE POOL</div>
                    <div className="text-white font-medium">$50,000 in prizes</div>
                  </div>
                  <div className="p-3 rounded-[8px] border border-[#1f1f22] bg-[#0b0b0c]">
                    <div className="text-[10px] font-mono text-[#6e727a] mb-1">DEADLINE</div>
                    <div className="text-white font-medium">Dec 15, 2026</div>
                  </div>
                  <div className="p-3 rounded-[8px] border border-[#1f1f22] bg-[#0b0b0c]">
                    <div className="text-[10px] font-mono text-[#6e727a] mb-1">FORMAT</div>
                    <div className="text-white font-medium">Online · Global</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 4: Asymmetric Split — Planning & Monitoring */}
        <section id="planning" className="py-20 sm:py-24 border-t border-[#1f1f22] px-4 sm:px-6">
          <div className="max-w-6xl mx-auto space-y-12">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              <div className="md:col-span-5">
                <h2 className="text-3xl sm:text-4xl font-medium tracking-[-0.025em] text-white leading-tight">
                  Planning and<br />monitoring
                </h2>
              </div>
              <div className="md:col-span-7 space-y-4">
                <p className="text-sm sm:text-base text-[#8a8f98] max-w-xl leading-relaxed">
                  Track every round-wise hackathon cutoff, project milestone, and member task in
                  one place. Color-coded urgency pills (&lt;7d red, &lt;14d yellow, 14d+ green),
                  ice-blue Frozen tags for submitted events, dismissible conflict alerts, and
                  My Board folder shortcuts keep critical work front and center.
                </p>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-white hover:text-zinc-300 transition-colors"
                >
                  <span>Explore calendar</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="p-5 rounded-[12px] border border-[#272729] bg-[#101011] space-y-3">
                <div className="text-[11px] font-mono text-[#6e727a]">DEADLINE INTELLIGENCE</div>
                <div className="space-y-2">
                  <div className="px-3 py-2 rounded-[6px] border border-[#1f1f22] bg-[#0b0b0c] flex items-center justify-between text-xs">
                    <span className="text-white">Round 2 Prototype Freeze</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-semantic-danger/15 text-semantic-danger border border-semantic-danger/30">
                      3d left
                    </span>
                  </div>
                  <div className="px-3 py-2 rounded-[6px] border border-[#1f1f22] bg-[#0b0b0c] flex items-center justify-between text-xs">
                    <span className="text-white">Final Submission Cutoff</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-semantic-warning/15 text-semantic-warning border border-semantic-warning/30">
                      9d left
                    </span>
                  </div>
                  <div className="px-3 py-2 rounded-[6px] border border-[#1f1f22] bg-[#0b0b0c] flex items-center justify-between text-xs">
                    <span className="text-white">Demo Day Pitch</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-semantic-success/15 text-semantic-success border border-semantic-success/30">
                      19d left
                    </span>
                  </div>
                  <div className="px-3 py-2 rounded-[6px] border border-[#1f1f22] bg-[#0b0b0c] flex items-center justify-between text-xs">
                    <span className="text-white">Kiroween 2026 (Submitted)</span>
                    <span
                      className="text-[10px] font-mono px-2 py-0.5 rounded-full border"
                      style={{
                        backgroundColor: "rgba(56, 189, 248, 0.16)",
                        color: "#7dd3fc",
                        borderColor: "rgba(56, 189, 248, 0.35)",
                      }}
                    >
                      Frozen
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-5 rounded-[12px] border border-[#272729] bg-[#101011] space-y-3">
                <div className="text-[11px] font-mono text-[#6e727a]">MEMBER TASK HIERARCHY</div>
                <div className="space-y-2 text-xs">
                  <div className="p-3 rounded-[6px] border border-[#1f1f22] bg-[#0b0b0c] flex items-center justify-between">
                    <span className="text-white font-medium">Riju · void-core + Deck the Pixels</span>
                    <span className="font-mono text-[10px] text-semantic-warning">2 active</span>
                  </div>
                  <div className="p-3 rounded-[6px] border border-[#1f1f22] bg-[#0b0b0c] flex items-center justify-between">
                    <span className="text-white font-medium">Alex · pixel-engine</span>
                    <span className="font-mono text-[10px] text-semantic-success">3 done</span>
                  </div>
                  <div className="p-3 rounded-[6px] border border-[#1f1f22] bg-[#0b0b0c] flex items-center justify-between">
                    <span className="text-white font-medium">Schedule Queue · PostgreSQL</span>
                    <span className="font-mono text-[10px] text-[#8a8f98]">SKIP LOCKED</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 5: Asymmetric Split — Void Agent & Hierarchical RAG */}
        <section id="agent" className="py-20 sm:py-24 border-t border-[#1f1f22] px-4 sm:px-6">
          <div className="max-w-6xl mx-auto space-y-12">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              <div className="md:col-span-5">
                <h2 className="text-3xl sm:text-4xl font-medium tracking-[-0.025em] text-white leading-tight">
                  Void Agent and<br />context RAG
                </h2>
              </div>
              <div className="md:col-span-7 space-y-4">
                <p className="text-sm sm:text-base text-[#8a8f98] max-w-xl leading-relaxed">
                  Switch seamlessly between Gemini models. Filter your context hierarchically from
                  Task → Project → Hackathon (or Hackathon → Project → Task) so Void answers with
                  exact README, sticky-note, and deadline grounding.
                </p>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-white hover:text-zinc-300 transition-colors"
                >
                  <span>Launch Void Agent</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-5 rounded-[12px] border border-[#272729] bg-[#101011] space-y-2.5">
                <div className="text-[11px] font-mono text-[#6e727a]">PROJECT SCOPE</div>
                <div className="text-xs text-white font-medium">
                  Reads README, tech stack, GitHub links, tasks, and pinned sticky notes.
                </div>
                <div className="text-[11px] font-mono text-[#6e727a]">CapBAC: project.read</div>
              </div>
              <div className="p-5 rounded-[12px] border border-[#272729] bg-[#101011] space-y-2.5">
                <div className="text-[11px] font-mono text-[#6e727a]">HACKATHON SCOPE</div>
                <div className="text-xs text-white font-medium">
                  Grounds in tracks, round deadlines, judging criteria, and linked projects.
                </div>
                <div className="text-[11px] font-mono text-[#6e727a]">CapBAC: competition.read</div>
              </div>
              <div className="p-5 rounded-[12px] border border-[#272729] bg-[#101011] space-y-2.5">
                <div className="text-[11px] font-mono text-[#6e727a]">REMOTE MCP · OAUTH 2.1</div>
                <div className="text-xs text-white font-medium">
                  Connect ChatGPT, Claude, or Cursor via PKCE (S256), DCR/CIMD, or scoped PATs.
                </div>
                <div className="text-[11px] font-mono text-[#6e727a]">read/write:projects · tasks · researches</div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 5.5: Researches Canvas, Shareable Briefs & Copy & Go JSON */}
        <section id="workspace-os" className="py-20 sm:py-24 border-t border-[#1f1f22] px-4 sm:px-6">
          <div className="max-w-6xl mx-auto space-y-12">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              <div className="md:col-span-5">
                <h2 className="text-3xl sm:text-4xl font-medium tracking-[-0.025em] text-white leading-tight">
                  Researches, briefs,<br />and zero-friction MCP
                </h2>
              </div>
              <div className="md:col-span-7 space-y-4">
                <p className="text-sm sm:text-base text-[#8a8f98] max-w-xl leading-relaxed">
                  Author multi-page technical specs in a Google Docs-style WYSIWYG canvas with
                  automatic Markdown parsing. Publish unique shareable brief links (public or
                  email-allowlisted), import structured JSON with Copy &amp; Go, or grant
                  co-owner permissions across your team.
                </p>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-white hover:text-zinc-300 transition-colors"
                >
                  <span>Open your workspace</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-5 rounded-[12px] border border-[#272729] bg-[#101011] space-y-2.5">
                <div className="text-[11px] font-mono text-[#6e727a]">MULTI-PAGE RESEARCHES</div>
                <div className="text-xs text-white font-medium">
                  Paginated WYSIWYG editor with live Markdown auto-parsing and structured JSON export.
                </div>
                <div className="text-[11px] font-mono text-[#6e727a]">Tiptap v2 · Copy &amp; Go LLM</div>
              </div>
              <div className="p-5 rounded-[12px] border border-[#272729] bg-[#101011] space-y-2.5">
                <div className="text-[11px] font-mono text-[#6e727a]">SHAREABLE BRIEFS</div>
                <div className="text-xs text-white font-medium">
                  Unique read-only links for Projects, Hackathons, and Researches with multi-email allowlists.
                </div>
                <div className="text-[11px] font-mono text-[#6e727a]">Public or Email-Gated</div>
              </div>
              <div className="p-5 rounded-[12px] border border-[#272729] bg-[#101011] space-y-2.5">
                <div className="text-[11px] font-mono text-[#6e727a]">CO-OWNER &amp; MCP ACCESS</div>
                <div className="text-xs text-white font-medium">
                  Promote members to Co-Owner, transfer ownership safely, and authorize external AI clients.
                </div>
                <div className="text-[11px] font-mono text-[#6e727a]">OAuth 2.1 PKCE · CapBAC DAG</div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 6: Architecture / Changelog Timeline */}
        <section id="changelog" className="py-20 sm:py-24 border-t border-[#1f1f22] px-4 sm:px-6">
          <div className="max-w-6xl mx-auto">
            <h2 className="text-3xl sm:text-4xl font-medium tracking-[-0.025em] text-white mb-12">
              Architecture
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 border-t border-[#1f1f22] pt-8">
              {CHANGELOG_ITEMS.map((item) => (
                <div key={item.date} className="space-y-3 relative">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        item.active ? "bg-rose-500" : "bg-[#3a3b40]"
                      }`}
                    />
                    <span className="text-[10px] font-mono text-[#6e727a] tracking-wider">
                      {item.date}
                    </span>
                  </div>
                  <h3 className="text-sm font-medium text-white">{item.title}</h3>
                  <p className="text-xs text-[#8a8f98] leading-relaxed">{item.summary}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
