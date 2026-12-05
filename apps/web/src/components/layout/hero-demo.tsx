"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  BookOpen,
  Bot,
  Braces,
  Calendar,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  ExternalLink,
  FolderGit2,
  FolderKanban,
  Globe,
  Layers,
  Lock,
  PanelLeftClose,
  Plus,
  Search,
  Send,
  Settings,
  Share2,
  Shield,
  StickyNote,
  Trophy,
  User as UserIcon,
  UserCircle,
  Users,
  Video,
  X,
  CheckSquare,
} from "lucide-react";

type DemoSection =
  | "command"
  | "tasks"
  | "calendar"
  | "void"
  | "profile"
  | "projects"
  | "researches"
  | "competitions"
  | "members"
  | "settings";

interface DemoTask {
  id: string;
  title: string;
  project: string;
  hackathon?: string;
  assignee: string;
  status: "not_started" | "started" | "in_progress" | "done";
  priority: "high" | "medium" | "urgent";
}

const INITIAL_TASKS: DemoTask[] = [
  {
    id: "t1",
    title: "Finalize CapBAC DAG inheritance tests",
    project: "void-core",
    hackathon: "Deck the Pixels",
    assignee: "Riju (You)",
    status: "done",
    priority: "high",
  },
  {
    id: "t2",
    title: "Wire round-wise deadline urgency pills",
    project: "void-core",
    hackathon: "Deck the Pixels",
    assignee: "Riju (You)",
    status: "started",
    priority: "urgent",
  },
  {
    id: "t3",
    title: "Record 3-minute architecture demo video",
    project: "pixel-engine",
    assignee: "Alex",
    status: "in_progress",
    priority: "medium",
  },
  {
    id: "t4",
    title: "Audit SSRF DNS pre-flight redirects",
    project: "void-core",
    hackathon: "HackMIT 2026",
    assignee: "Maya (Private)",
    status: "not_started",
    priority: "high",
  },
];

const DEMO_STICKY_NOTES = [
  {
    id: "sn1",
    title: "Zero-Redis Postgres Job Queue",
    author: "Riju",
    color: "#fef08a",
    desc: "Use SELECT ... FOR UPDATE SKIP LOCKED on scheduled_jobs for atomic reminder dispatch without Redis.",
  },
  {
    id: "sn2",
    title: "SSRF DNS Pre-flight Guard",
    author: "Alex",
    color: "#bfdbfe",
    desc: "Resolve hostnames before httpx request and block 127.0.0.0/8, 10.0.0.0/8, 169.254.0.0/16 across max 3 redirects.",
  },
  {
    id: "sn3",
    title: "Pitch Deck Visuals",
    author: "Maya",
    color: "#fed7aa",
    desc: "Highlight multi-tenant isolation + Void Agent hierarchical RAG context in slide 4.",
  },
];

export function HeroDemo() {
  const [section, setSection] = useState<DemoSection>("command");
  const [conflictDismissed, setConflictDismissed] = useState(false);
  const [tasks, setTasks] = useState<DemoTask[]>(INITIAL_TASKS);
  const [expandedMember, setExpandedMember] = useState<string>("Riju (You)");
  const [calMode, setCalMode] = useState<"month" | "agenda">("month");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedSticky, setExpandedSticky] = useState<(typeof DEMO_STICKY_NOTES)[0] | null>(null);
  const [voidMode, setVoidMode] = useState<"rag" | "free">("rag");
  const [voidInput, setVoidInput] = useState("");
  const [voidMessages, setVoidMessages] = useState<{ role: "user" | "assistant"; text: string }[]>([
    { role: "user", text: "What deadlines are urgent in Deck the Pixels?" },
    {
      role: "assistant",
      text: "Round 2 Prototype Freeze is in 3d left (red) and Final Submission is in 9d left (yellow). Task 'Wire round-wise deadline urgency pills' is currently started.",
    },
  ]);

  const toggleTaskDone = (id: string) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id ? { ...t, status: t.status === "done" ? "not_started" : "done" } : t
      )
    );
  };

  const updateTaskStatus = (id: string, status: DemoTask["status"]) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
  };

  const sendVoid = (e: React.FormEvent) => {
    e.preventDefault();
    if (!voidInput.trim()) return;
    const q = voidInput.trim();
    setVoidMessages((prev) => [
      ...prev,
      { role: "user", text: q },
      {
        role: "assistant",
        text: `(${voidMode.toUpperCase()} · Gemini 3 Flash) Core Startup has ${
          tasks.filter((t) => t.status !== "done").length
        } active tasks across void-core and Deck the Pixels.`,
      },
    ]);
    setVoidInput("");
  };

  const navItem = (
    key: DemoSection,
    label: string,
    Icon: React.ComponentType<{ className?: string }>
  ) => {
    const active = section === key;
    return (
      <button
        type="button"
        onClick={() => setSection(key)}
        className={`w-full flex items-center gap-2 px-2 py-1 rounded-[5px] text-[11px] transition-colors text-left ${
          active
            ? "bg-surface-secondary text-white font-medium"
            : "text-text-secondary hover:bg-surface-hover hover:text-white"
        }`}
      >
        <Icon className="w-3.5 h-3.5 text-text-muted flex-shrink-0" />
        <span className="truncate">{label}</span>
      </button>
    );
  };

  return (
    <div className="relative w-full max-w-6xl mx-auto">
      {/* Subtle monochrome floor glow */}
      <div className="pointer-events-none absolute -inset-x-8 -bottom-12 h-36 bg-gradient-to-t from-white/[0.045] via-white/[0.015] to-transparent blur-2xl" />

      {/* Full-Proportioned Scaled Dashboard Frame */}
      <div className="relative rounded-[12px] border border-[#272729] bg-[#080809] shadow-[0_28px_90px_rgba(0,0,0,0.9)] overflow-hidden text-left flex flex-col md:h-[600px]">
        {/* Top Application Bar */}
        <header className="h-11 border-b border-[#1f1f22] bg-[#101011] px-3 sm:px-4 flex items-center justify-between gap-2 flex-shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <PanelLeftClose className="w-3.5 h-3.5 text-text-muted hidden md:block" />
            <div className="flex items-center gap-1.5 font-bold text-xs text-white">
              <div className="w-3.5 h-3.5 rounded-[2px] bg-white flex items-center justify-center">
                <div className="w-1.5 h-1.5 bg-[#080809] rounded-[0.5px]" />
              </div>
              <span>void</span>
            </div>
            <div className="h-3.5 w-[1px] bg-[#272729]" />
            <div className="flex items-center gap-1 text-[11px] font-medium text-text-secondary truncate">
              <span className="truncate">Core Startup (owner)</span>
              <ChevronDown className="w-3 h-3 text-text-muted flex-shrink-0" />
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="hidden sm:flex items-center gap-2 bg-[#161618] border border-[#272729] hover:border-[#3a3b40] rounded-[6px] px-2.5 py-1 text-[11px] text-text-muted w-64 justify-between transition-colors"
          >
            <span className="flex items-center gap-1.5">
              <Search className="w-3 h-3" />
              <span>Search workspace...</span>
            </span>
            <span className="font-mono text-[9px] px-1 py-0.5 rounded bg-[#101011] border border-[#272729]">
              ⌘K
            </span>
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="sm:hidden p-1 text-text-muted hover:text-white"
              aria-label="Open demo search"
            >
              <Search className="w-3.5 h-3.5" />
            </button>
            <div className="relative">
              <Bell className="w-3.5 h-3.5 text-text-muted" />
              <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-semantic-warning" />
            </div>
            <button
              type="button"
              onClick={() => setSection("profile")}
              className="w-5 h-5 rounded-full bg-[#1b1b1e] border border-[#272729] flex items-center justify-center text-[10px] font-mono text-white"
              title="My Profile"
            >
              R
            </button>
          </div>
        </header>

        {/* Mobile Section Switcher */}
        <div className="flex md:hidden items-center gap-1 px-3 py-2 border-b border-[#1f1f22] bg-[#0d0d0f] overflow-x-auto flex-shrink-0">
          {(
            [
              ["command", "Command"],
              ["tasks", "Tasks"],
              ["calendar", "Calendar"],
              ["void", "Void Agent"],
              ["projects", "Projects"],
              ["competitions", "Hackathons"],
              ["members", "Members"],
              ["settings", "CapBAC"],
            ] as [DemoSection, string][]
          ).map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              onClick={() => setSection(k)}
              className={`px-2 py-1 rounded-[4px] text-[10px] font-mono whitespace-nowrap ${
                section === k ? "bg-[#1c1c1f] text-white" : "text-text-muted"
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex flex-1 min-h-0 overflow-hidden relative">
          {/* Left Sidebar */}
          <aside className="hidden md:flex w-52 border-r border-[#1f1f22] bg-[#101011] p-3 flex-col justify-between flex-shrink-0 overflow-y-auto">
            <div className="space-y-4">
              <div>
                <div className="text-[12px] font-semibold text-white px-2 mb-1.5">Personal</div>
                <div className="space-y-0.5">
                  {navItem("command", "Today & Command", Layers)}
                  {navItem("tasks", "Tasks & Issues", CheckSquare)}
                  {navItem("calendar", "Calendar & Deadlines", Calendar)}
                  {navItem("void", "Void Agent", Bot)}
                  {navItem("profile", "My Profile", UserCircle)}
                </div>
              </div>

              <div>
                <div className="text-[12px] font-semibold text-white px-2 mb-1.5">Workspace</div>
                <div className="space-y-0.5">
                  {navItem("projects", "Projects", FolderKanban)}
                  {navItem("researches", "Researches", BookOpen)}
                  {navItem("competitions", "Hackathons & Events", Trophy)}
                </div>
              </div>

              <div>
                <div className="text-[12px] font-semibold text-white px-2 mb-1.5">Management</div>
                <div className="space-y-0.5">
                  {navItem("members", "Members & Private IDs", Users)}
                  {navItem("settings", "Settings & CapBAC", Settings)}
                </div>
              </div>
            </div>

            <div className="pt-2.5 border-t border-[#1f1f22] text-[10px] font-mono text-text-muted flex items-center justify-between px-1">
              <span>Riju · Demo Mode</span>
              <span className="w-1.5 h-1.5 rounded-full bg-semantic-success" />
            </div>
          </aside>

          {/* Main Scrollable Demo Canvas */}
          <div className="flex-1 min-w-0 overflow-y-auto p-4 sm:p-6 bg-[#0a0a0b]">
            {section === "command" && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#1f1f22]">
                  <div>
                    <div className="text-base font-medium text-white">Today&apos;s Command Center</div>
                    <div className="text-[11px] font-mono text-text-muted">
                      Core Startup · {tasks.length} tasks · 3 deadlines · 2 projects · 2 competitions
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSection("projects")}
                      className="px-2.5 py-1 rounded-[5px] border border-[#272729] bg-[#141416] text-[11px] text-white hover:bg-[#1b1b1e]"
                    >
                      + New Project
                    </button>
                    <button
                      type="button"
                      onClick={() => setSection("tasks")}
                      className="px-2.5 py-1 rounded-[5px] bg-white text-[#080809] text-[11px] font-medium"
                    >
                      + New Task
                    </button>
                  </div>
                </div>

                {/* Conflict Banner */}
                {!conflictDismissed ? (
                  <div className="p-3 rounded-[8px] border border-[#272729] bg-[#101011] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs text-text-primary min-w-0">
                      <AlertTriangle className="w-3.5 h-3.5 text-semantic-warning flex-shrink-0" />
                      <span className="truncate">
                        48h Deadline Spike: Deck the Pixels Round 2 &amp; Prototype Freeze overlap
                      </span>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => setConflictDismissed(true)}
                        className="text-[10px] font-mono px-2 py-0.5 rounded border border-[#272729] bg-[#141416] text-text-secondary hover:text-white transition-colors"
                      >
                        Mark read
                      </button>
                      <button
                        type="button"
                        onClick={() => setSection("calendar")}
                        className="text-[11px] font-mono text-text-secondary hover:text-white"
                      >
                        Calendar →
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="px-3 py-2 rounded-[8px] border border-[#1f1f22] bg-[#0b0b0c] flex items-center justify-between text-[11px] font-mono text-text-muted">
                    <span>Warnings marked as read</span>
                    <button
                      type="button"
                      onClick={() => setConflictDismissed(false)}
                      className="text-text-secondary hover:text-white underline underline-offset-2"
                    >
                      Restore
                    </button>
                  </div>
                )}

                {/* My Board (macOS-style monochromatic folders) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-text-muted">
                      My Board
                    </span>
                    <span className="text-[10px] font-mono text-text-muted">
                      Pinned Shortcuts
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    {(
                      [
                        {
                          label: "void-core",
                          kind: "Project",
                          Icon: FolderKanban,
                          target: "projects" as DemoSection,
                        },
                        {
                          label: "CapBAC Spec v2",
                          kind: "Research",
                          Icon: BookOpen,
                          target: "researches" as DemoSection,
                        },
                        {
                          label: "Deck the Pixels",
                          kind: "Event",
                          Icon: Trophy,
                          target: "competitions" as DemoSection,
                        },
                      ] as const
                    ).map(({ label, kind, Icon, target }) => (
                      <button
                        key={label}
                        type="button"
                        onClick={() => setSection(target)}
                        className="group flex flex-col items-center text-center focus:outline-none"
                      >
                        <div className="w-full relative pt-2">
                          <div className="w-9 h-2 rounded-t-[4px] bg-[#1c1c20] border border-b-0 border-[#272729] ml-1.5 group-hover:bg-[#232328] transition-colors" />
                          <div className="w-full h-14 rounded-[7px] rounded-tl-[2px] border border-[#272729] bg-[#121214] group-hover:bg-[#17171a] group-hover:border-[#3a3a3f] transition-colors flex items-center justify-center">
                            <Icon className="w-4 h-4 text-text-secondary group-hover:text-white transition-colors" />
                          </div>
                        </div>
                        <span className="mt-1.5 text-[11px] font-medium text-white truncate max-w-full">
                          {label}
                        </span>
                        <span className="text-[9px] font-mono text-text-muted">{kind}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 2x2 Fixed-Height Scrollable Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* My Tasks */}
                  <div className="h-[190px] p-4 rounded-[10px] border border-[#272729] bg-[#101011] flex flex-col">
                    <div className="flex items-center justify-between mb-2.5">
                      <span className="text-xs font-medium text-white flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-text-secondary" />
                        My Tasks
                      </span>
                      <button
                        type="button"
                        onClick={() => setSection("tasks")}
                        className="text-[10px] font-mono text-text-muted hover:text-white"
                      >
                        View all →
                      </button>
                    </div>
                    <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-1">
                      {tasks.map((t) => (
                        <div
                          key={t.id}
                          className="px-2.5 py-1.5 rounded-[5px] border border-[#1f1f22] bg-[#141416] flex items-center justify-between gap-2"
                        >
                          <button
                            type="button"
                            onClick={() => toggleTaskDone(t.id)}
                            className="flex items-center gap-2 min-w-0 text-left"
                          >
                            {t.status === "done" ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-semantic-success flex-shrink-0" />
                            ) : (
                              <Circle className="w-3.5 h-3.5 text-text-muted flex-shrink-0" />
                            )}
                            <span
                              className={`text-[11px] truncate ${
                                t.status === "done" ? "line-through text-text-muted" : "text-white"
                              }`}
                            >
                              {t.title}
                            </span>
                          </button>
                          <select
                            value={t.status}
                            onChange={(e) =>
                              updateTaskStatus(t.id, e.target.value as DemoTask["status"])
                            }
                            className="h-5 rounded-full bg-[#101011] border border-[#272729] px-1.5 text-[9px] font-mono text-text-secondary"
                          >
                            <option value="not_started">Not Started</option>
                            <option value="started">Started</option>
                            <option value="in_progress">In Progress</option>
                            <option value="done">Done</option>
                          </select>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Upcoming Deadlines */}
                  <div className="h-[190px] p-4 rounded-[10px] border border-[#272729] bg-[#101011] flex flex-col">
                    <div className="flex items-center justify-between mb-2.5">
                      <span className="text-xs font-medium text-white flex items-center gap-1.5">
                        <CalendarClock className="w-3.5 h-3.5 text-text-secondary" />
                        Upcoming Deadlines
                      </span>
                      <button
                        type="button"
                        onClick={() => setSection("calendar")}
                        className="text-[10px] font-mono text-text-muted hover:text-white"
                      >
                        Calendar →
                      </button>
                    </div>
                    <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-1">
                      <button
                        type="button"
                        onClick={() => setSection("competitions")}
                        className="w-full px-2.5 py-2 rounded-[5px] border border-[#1f1f22] bg-[#141416] hover:bg-[#1a1a1d] flex items-center justify-between gap-2 text-left"
                      >
                        <div className="min-w-0">
                          <div className="text-[11px] text-white truncate">
                            Deck the Pixels · Round 2 Freeze
                          </div>
                          <div className="text-[9px] font-mono text-text-muted">Dec 1, 2026</div>
                        </div>
                        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded-full bg-semantic-danger/15 text-semantic-danger border border-semantic-danger/30 flex-shrink-0">
                          3d left
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSection("competitions")}
                        className="w-full px-2.5 py-2 rounded-[5px] border border-[#1f1f22] bg-[#141416] hover:bg-[#1a1a1d] flex items-center justify-between gap-2 text-left"
                      >
                        <div className="min-w-0">
                          <div className="text-[11px] text-white truncate">
                            Kiroween 2026 — Submitted
                          </div>
                          <div className="text-[9px] font-mono text-text-muted">Dec 4, 2026</div>
                        </div>
                        <span
                          className="text-[9px] font-mono px-1.5 py-0.5 rounded-full border flex-shrink-0"
                          style={{
                            backgroundColor: "rgba(56, 189, 248, 0.16)",
                            color: "#7dd3fc",
                            borderColor: "rgba(56, 189, 248, 0.35)",
                          }}
                        >
                          Frozen
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSection("competitions")}
                        className="w-full px-2.5 py-2 rounded-[5px] border border-[#1f1f22] bg-[#141416] hover:bg-[#1a1a1d] flex items-center justify-between gap-2 text-left"
                      >
                        <div className="min-w-0">
                          <div className="text-[11px] text-white truncate">
                            Deck the Pixels — Final Submission
                          </div>
                          <div className="text-[9px] font-mono text-text-muted">Dec 7, 2026</div>
                        </div>
                        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded-full bg-semantic-warning/15 text-semantic-warning border border-semantic-warning/30 flex-shrink-0">
                          9d left
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSection("competitions")}
                        className="w-full px-2.5 py-2 rounded-[5px] border border-[#1f1f22] bg-[#141416] hover:bg-[#1a1a1d] flex items-center justify-between gap-2 text-left"
                      >
                        <div className="min-w-0">
                          <div className="text-[11px] text-white truncate">
                            HackMIT 2026 — Submission
                          </div>
                          <div className="text-[9px] font-mono text-text-muted">Dec 17, 2026</div>
                        </div>
                        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded-full bg-semantic-success/15 text-semantic-success border border-semantic-success/30 flex-shrink-0">
                          19d left
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Latest Projects */}
                  <div className="h-[160px] p-4 rounded-[10px] border border-[#272729] bg-[#101011] flex flex-col">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-medium text-white flex items-center gap-1.5">
                        <FolderKanban className="w-3.5 h-3.5 text-text-secondary" />
                        Latest Projects
                      </span>
                      <button
                        type="button"
                        onClick={() => setSection("projects")}
                        className="text-[10px] font-mono text-text-muted hover:text-white"
                      >
                        View all →
                      </button>
                    </div>
                    <div className="space-y-1.5 overflow-y-auto">
                      <button
                        type="button"
                        onClick={() => setSection("projects")}
                        className="w-full px-2.5 py-2 rounded-[5px] border border-[#1f1f22] bg-[#141416] hover:bg-[#1a1a1d] flex items-center justify-between text-[11px]"
                      >
                        <span className="text-white font-medium">void-core</span>
                        <span className="font-mono text-[10px] text-text-muted">active</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSection("projects")}
                        className="w-full px-2.5 py-2 rounded-[5px] border border-[#1f1f22] bg-[#141416] hover:bg-[#1a1a1d] flex items-center justify-between text-[11px]"
                      >
                        <span className="text-white font-medium">pixel-engine</span>
                        <span className="font-mono text-[10px] text-text-muted">planned</span>
                      </button>
                    </div>
                  </div>

                  {/* Latest Hackathons */}
                  <div className="h-[160px] p-4 rounded-[10px] border border-[#272729] bg-[#101011] flex flex-col">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-medium text-white flex items-center gap-1.5">
                        <Trophy className="w-3.5 h-3.5 text-text-secondary" />
                        Latest Hackathons
                      </span>
                      <button
                        type="button"
                        onClick={() => setSection("competitions")}
                        className="text-[10px] font-mono text-text-muted hover:text-white"
                      >
                        View all →
                      </button>
                    </div>
                    <div className="space-y-1.5 overflow-y-auto">
                      <button
                        type="button"
                        onClick={() => setSection("competitions")}
                        className="w-full px-2.5 py-2 rounded-[5px] border border-[#1f1f22] bg-[#141416] hover:bg-[#1a1a1d] flex items-center justify-between text-[11px]"
                      >
                        <span className="text-white font-medium">Deck the Pixels</span>
                        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded-full bg-semantic-danger/15 text-semantic-danger border border-semantic-danger/30">
                          3d left
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSection("competitions")}
                        className="w-full px-2.5 py-2 rounded-[5px] border border-[#1f1f22] bg-[#141416] hover:bg-[#1a1a1d] flex items-center justify-between text-[11px]"
                      >
                        <span className="text-white font-medium">HackMIT 2026</span>
                        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded-full bg-semantic-success/15 text-semantic-success border border-semantic-success/30">
                          19d left
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {section === "tasks" && (
              <div className="space-y-4">
                <div className="pb-3 border-b border-[#1f1f22] flex items-center justify-between">
                  <div>
                    <div className="text-base font-medium text-white">Tasks &amp; Issues</div>
                    <div className="text-[11px] font-mono text-text-muted">
                      Expandable By-Member → Project / Hackathon → Task hierarchy
                    </div>
                  </div>
                </div>
                {["Riju (You)", "Alex", "Maya (Private)"].map((member) => {
                  const mTasks = tasks.filter((t) => t.assignee === member);
                  const open = expandedMember === member;
                  return (
                    <div
                      key={member}
                      className="rounded-[8px] border border-[#272729] bg-[#101011] overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedMember(open ? "" : member)}
                        className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs hover:bg-[#161618]"
                      >
                        <span className="flex items-center gap-2 text-white font-medium">
                          {open ? (
                            <ChevronDown className="w-3.5 h-3.5 text-text-muted" />
                          ) : (
                            <ChevronRight className="w-3.5 h-3.5 text-text-muted" />
                          )}
                          <UserIcon className="w-3.5 h-3.5 text-text-secondary" />
                          {member}
                        </span>
                        <span className="text-[10px] font-mono text-text-muted">
                          {mTasks.length} tasks
                        </span>
                      </button>
                      {open && (
                        <div className="border-t border-[#1f1f22] p-3 space-y-2 bg-[#0c0c0e]">
                          {mTasks.map((t) => (
                            <div
                              key={t.id}
                              className="px-3 py-2 rounded-[6px] border border-[#1f1f22] bg-[#141416] flex items-center justify-between gap-2 text-xs"
                            >
                              <div className="min-w-0">
                                <div className="text-white truncate">{t.title}</div>
                                <div className="text-[10px] font-mono text-text-muted">
                                  {t.project}
                                  {t.hackathon ? ` · ${t.hackathon}` : ""}
                                </div>
                              </div>
                              <select
                                value={t.status}
                                onChange={(e) =>
                                  updateTaskStatus(t.id, e.target.value as DemoTask["status"])
                                }
                                className="h-6 rounded-full bg-[#101011] border border-[#272729] px-2 text-[10px] font-mono text-text-secondary"
                              >
                                <option value="not_started">Not Started</option>
                                <option value="started">Started</option>
                                <option value="in_progress">In Progress</option>
                                <option value="done">Done</option>
                              </select>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {section === "calendar" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#1f1f22]">
                  <div>
                    <div className="text-base font-medium text-white">Calendar &amp; Deadlines</div>
                    <div className="text-[11px] font-mono text-text-muted">
                      December 2026 · Unified tasks, rounds &amp; milestones
                    </div>
                  </div>
                  <div className="flex items-center rounded-[5px] border border-[#272729] bg-[#101011] p-0.5 text-[10px] font-mono">
                    <button
                      type="button"
                      onClick={() => setCalMode("month")}
                      className={`px-2 py-0.5 rounded-[3px] ${
                        calMode === "month" ? "bg-[#1c1c1f] text-white" : "text-text-muted"
                      }`}
                    >
                      Month
                    </button>
                    <button
                      type="button"
                      onClick={() => setCalMode("agenda")}
                      className={`px-2 py-0.5 rounded-[3px] ${
                        calMode === "agenda" ? "bg-[#1c1c1f] text-white" : "text-text-muted"
                      }`}
                    >
                      Agenda
                    </button>
                  </div>
                </div>

                {calMode === "month" ? (
                  <div className="rounded-[8px] border border-[#272729] bg-[#101011] overflow-x-auto">
                    <div className="min-w-[520px] grid grid-cols-7 text-[10px] font-mono">
                      {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                        <div
                          key={d}
                          className="p-2 border-b border-r last:border-r-0 border-[#1f1f22] text-text-muted"
                        >
                          {d}
                        </div>
                      ))}
                      {Array.from({ length: 14 }, (_, idx) => {
                        const day = idx + 1;
                        return (
                          <div
                            key={day}
                            className="h-20 p-1.5 border-b border-r border-[#1f1f22] space-y-1"
                          >
                            <div className="text-text-secondary">{day}</div>
                            {day === 1 && (
                              <div className="px-1 py-0.5 rounded bg-[#18181b] border border-[#272729]">
                                <span className="text-[8px] px-1 rounded-full bg-semantic-danger/15 text-semantic-danger">
                                  3d left
                                </span>
                                <div className="text-[9px] text-white truncate mt-0.5">
                                  Round 2 Freeze
                                </div>
                              </div>
                            )}
                            {day === 7 && (
                              <div className="px-1 py-0.5 rounded bg-[#18181b] border border-[#272729]">
                                <span className="text-[8px] px-1 rounded-full bg-semantic-warning/15 text-semantic-warning">
                                  9d left
                                </span>
                                <div className="text-[9px] text-white truncate mt-0.5">
                                  Final Submit
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="p-3 rounded-[8px] border border-[#272729] bg-[#101011] flex items-center justify-between text-xs">
                      <span className="text-white">Deck the Pixels · Round 2 Prototype Freeze</span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-semantic-danger/15 text-semantic-danger">
                        3d left
                      </span>
                    </div>
                    <div className="p-3 rounded-[8px] border border-[#272729] bg-[#101011] flex items-center justify-between text-xs">
                      <span className="text-white">Deck the Pixels — Final Submission</span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-semantic-warning/15 text-semantic-warning">
                        9d left
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {section === "void" && (
              <div className="h-full flex flex-col justify-between space-y-3">
                <div className="flex items-center gap-2 pb-2.5 border-b border-[#1f1f22] overflow-x-auto text-[10px] font-mono">
                  <span className="px-2 py-1 rounded bg-[#141416] border border-[#272729] text-white">
                    Gemini 3 Flash Preview
                  </span>
                  <div className="flex rounded border border-[#272729] bg-[#101011] p-0.5">
                    <button
                      type="button"
                      onClick={() => setVoidMode("rag")}
                      className={`px-2 py-0.5 rounded ${
                        voidMode === "rag" ? "bg-[#1c1c1f] text-white" : "text-text-muted"
                      }`}
                    >
                      RAG
                    </button>
                    <button
                      type="button"
                      onClick={() => setVoidMode("free")}
                      className={`px-2 py-0.5 rounded ${
                        voidMode === "free" ? "bg-[#1c1c1f] text-white" : "text-text-muted"
                      }`}
                    >
                      Free
                    </button>
                  </div>
                  <span className="px-2 py-1 rounded bg-[#141416] border border-[#272729] text-text-secondary">
                    void-core
                  </span>
                  <span className="px-2 py-1 rounded bg-[#141416] border border-[#272729] text-text-secondary">
                    Deck the Pixels
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
                  {voidMessages.map((m, idx) => (
                    <div
                      key={idx}
                      className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-[8px] px-3 py-2 text-xs leading-relaxed ${
                          m.role === "user"
                            ? "bg-[#1c1c1f] border border-[#272729] text-white"
                            : "bg-[#101011] border border-[#1f1f22] text-text-secondary"
                        }`}
                      >
                        {m.role === "assistant" && (
                          <div className="text-[9px] font-mono text-text-muted mb-1">VOID</div>
                        )}
                        {m.text}
                      </div>
                    </div>
                  ))}
                </div>

                <form onSubmit={sendVoid} className="flex items-center gap-2 pt-2 border-t border-[#1f1f22]">
                  <input
                    type="text"
                    value={voidInput}
                    onChange={(e) => setVoidInput(e.target.value)}
                    placeholder="Ask Void about your demo workspace..."
                    className="flex-1 px-3 py-2 rounded-[6px] bg-[#101011] border border-[#272729] text-xs text-white placeholder:text-text-muted focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="h-8 px-3 rounded-[6px] bg-white text-[#080809] flex items-center justify-center"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            )}

            {section === "projects" && (
              <div className="space-y-4">
                <div className="pb-3 border-b border-[#1f1f22] flex items-center justify-between">
                  <div>
                    <div className="text-base font-medium text-white">void-core</div>
                    <div className="text-[11px] font-mono text-text-muted">
                      Next.js 15, FastAPI, PostgreSQL 16, CapBAC
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#272729] bg-[#101011] text-text-secondary">
                      <FolderGit2 className="w-3 h-3" /> GitHub <ExternalLink className="w-2.5 h-2.5" />
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#272729] bg-[#101011] text-text-secondary">
                      <Globe className="w-3 h-3" /> Live
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#272729] bg-[#101011] text-text-secondary">
                      <Video className="w-3 h-3" /> Demo
                    </span>
                  </div>
                </div>

                <div className="p-3.5 rounded-[8px] border border-[#272729] bg-[#101011] text-xs space-y-1.5">
                  <div className="text-[10px] font-mono uppercase text-text-muted">
                    Technical README (Markdown)
                  </div>
                  <div className="text-white font-semibold"># Multi-Tenant CapBAC Engine</div>
                  <p className="text-text-secondary">
                    Supports workspace-scoped private members, DAG permission inheritance from
                    competitions to linked projects, and SHA-256 frozen submissions.
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-medium text-white flex items-center gap-1.5">
                    <StickyNote className="w-3.5 h-3.5 text-text-secondary" />
                    Sticky Notes &amp; Pinned Ideas (click to expand)
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {DEMO_STICKY_NOTES.map((sn) => (
                      <button
                        key={sn.id}
                        type="button"
                        onClick={() => setExpandedSticky(sn)}
                        style={{ backgroundColor: sn.color }}
                        className="aspect-square p-3 rounded-[8px] text-zinc-900 text-left flex flex-col justify-between hover:-translate-y-0.5 transition-transform"
                      >
                        <div className="text-xs font-semibold">{sn.title}</div>
                        <div className="text-[10px] font-mono opacity-80 border-t border-black/10 pt-1.5">
                          @{sn.author}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {section === "competitions" && (
              <div className="space-y-4">
                <div className="pb-3 border-b border-[#1f1f22] flex items-center justify-between gap-2">
                  <div>
                    <div className="text-base font-medium text-white">Deck the Pixels</div>
                    <div className="text-[11px] font-mono text-text-muted">
                      Online · $25,000 Prize Pool · Linked to void-core
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded border border-[#272729] bg-[#101011] text-text-secondary">
                      <Share2 className="w-2.5 h-2.5" /> Share
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded border border-[#272729] bg-[#101011] text-text-secondary">
                      <Braces className="w-2.5 h-2.5" /> Copy &amp; Go
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-semantic-danger/15 text-semantic-danger border border-semantic-danger/30">
                      3d left
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-medium text-white">Competition Rounds</div>
                  <div className="p-2.5 rounded-[6px] border border-[#272729] bg-[#101011] flex items-center justify-between text-xs">
                    <span className="text-white">1. Idea &amp; Pitch Deck (Submitted)</span>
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
                  <div className="p-2.5 rounded-[6px] border border-[#272729] bg-[#101011] flex items-center justify-between text-xs">
                    <span className="text-white">2. Prototype Freeze</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-semantic-danger/15 text-semantic-danger">
                      3d left
                    </span>
                  </div>
                  <div className="p-2.5 rounded-[6px] border border-[#272729] bg-[#101011] flex items-center justify-between text-xs">
                    <span className="text-white">3. Final Submission</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-semantic-warning/15 text-semantic-warning">
                      9d left
                    </span>
                  </div>
                </div>

                <div className="p-3 rounded-[8px] border border-[#272729] bg-[#101011] flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 text-white">
                    <Lock className="w-3.5 h-3.5 text-text-secondary" />
                    <span>Frozen Submission Snapshot v1.0</span>
                  </div>
                  <span className="font-mono text-[10px] text-text-muted">sha256:9f84a2c...</span>
                </div>
              </div>
            )}

            {section === "researches" && (
              <div className="space-y-4">
                <div className="pb-3 border-b border-[#1f1f22] flex items-center justify-between gap-2">
                  <div>
                    <div className="text-base font-medium text-white">CapBAC &amp; DAG Inheritance</div>
                    <div className="text-[11px] font-mono text-text-muted">
                      Multi-Page Research Canvas · Markdown Auto-Parsed · 2 Pages
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded border border-[#272729] bg-[#101011] text-text-secondary">
                      <Share2 className="w-2.5 h-2.5" /> Share Link
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded border border-[#272729] bg-[#101011] text-text-secondary">
                      <Braces className="w-2.5 h-2.5" /> JSON
                    </span>
                  </div>
                </div>

                {/* Google Docs-style Page 1 */}
                <div className="rounded-[8px] border border-[#272729] bg-[#0d0d0f] p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-[9px] font-mono uppercase tracking-wider text-text-muted border-b border-[#1f1f22] pb-1.5">
                    <span>Page 1 · Abstract &amp; Capability Model</span>
                    <span>WYSIWYG Rich Text</span>
                  </div>
                  <div className="text-sm font-semibold text-white">
                    1. Cascading Revocation over Directed Acyclic Graphs
                  </div>
                  <p className="text-[11px] text-text-secondary leading-relaxed">
                    Every workspace resource inherits capability grants along a strict DAG. Revoking a parent capability immediately invalidates downstream delegated tokens without scanning unrelated tenant partitions.
                  </p>
                  <div className="p-2 rounded-[5px] border border-[#1f1f22] bg-[#121214] text-[10px] font-mono text-text-secondary">
                    mcp_scope: read:projects write:researches · OAuth 2.1 PKCE (S256)
                  </div>
                </div>

                {/* Page 2 preview */}
                <div className="rounded-[8px] border border-[#272729] bg-[#0d0d0f] p-3 flex items-center justify-between text-[11px]">
                  <span className="text-text-secondary font-mono">
                    Page 2 · Benchmark Evaluation &amp; Citations
                  </span>
                  <span className="text-[10px] font-mono text-text-muted">Allowlist: 2 emails</span>
                </div>
              </div>
            )}

            {section === "profile" && (
              <div className="space-y-4">
                <div className="pb-3 border-b border-[#1f1f22]">
                  <div className="text-base font-medium text-white">My Profile</div>
                  <div className="text-[11px] font-mono text-text-muted">
                    Personal details &amp; opportunity-matching tags
                  </div>
                </div>
                <div className="p-4 rounded-[10px] border border-[#272729] bg-[#101011] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <div className="text-[10px] font-mono text-text-muted">DISPLAY NAME</div>
                    <div className="text-white mt-0.5">Riju</div>
                  </div>
                  <div>
                    <div className="text-[10px] font-mono text-text-muted">DESIGNATION</div>
                    <div className="text-white mt-0.5">Founder &amp; Systems Engineer</div>
                  </div>
                  <div className="sm:col-span-2">
                    <div className="text-[10px] font-mono text-text-muted mb-1">SKILLS &amp; TAGS</div>
                    <div className="flex flex-wrap gap-1.5">
                      {["Next.js", "FastAPI", "PostgreSQL", "CapBAC", "AI Systems"].map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded border border-[#272729] bg-[#141416] text-[10px] font-mono text-text-secondary"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {section === "members" && (
              <div className="space-y-3">
                <div className="pb-3 border-b border-[#1f1f22] flex items-center justify-between">
                  <div className="text-base font-medium text-white">Members &amp; Private IDs</div>
                  <span className="text-[11px] font-mono text-text-muted">3 members</span>
                </div>
                {[
                  { name: "Riju", role: "owner", type: "Standard Account" },
                  { name: "Alex", role: "member", type: "Invited via Email" },
                  { name: "Maya", role: "member", type: "Workspace Private ID" },
                ].map((m) => (
                  <div
                    key={m.name}
                    className="px-3.5 py-2.5 rounded-[8px] border border-[#272729] bg-[#101011] flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="text-white font-medium">{m.name}</div>
                      <div className="text-[10px] font-mono text-text-muted">{m.type}</div>
                    </div>
                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded border border-[#272729] bg-[#141416] text-text-secondary">
                      {m.role}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {section === "settings" && (
              <div className="space-y-4">
                <div className="pb-3 border-b border-[#1f1f22]">
                  <div className="text-base font-medium text-white">Settings &amp; CapBAC</div>
                  <div className="text-[11px] font-mono text-text-muted">
                    Zero-trust capability grants &amp; role matrix
                  </div>
                </div>
                <div className="p-3.5 rounded-[8px] border border-[#272729] bg-[#101011] space-y-2">
                  <div className="text-xs font-medium text-white flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-text-secondary" />
                    Active Resource Access Grants
                  </div>
                  <div className="text-[11px] font-mono text-text-secondary flex justify-between border-t border-[#1f1f22] pt-2">
                    <span>Alex · project: void-core</span>
                    <span>editor · Direct</span>
                  </div>
                  <div className="text-[11px] font-mono text-text-secondary flex justify-between border-t border-[#1f1f22] pt-2">
                    <span>Maya · competition: Deck the Pixels</span>
                    <span>viewer · Inherited</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Demo Command Search Overlay */}
          {searchOpen && (
            <div
              className="absolute inset-0 z-30 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
              onClick={() => setSearchOpen(false)}
            >
              <div
                className="w-full max-w-md rounded-[10px] border border-[#272729] bg-[#141416] overflow-hidden shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center gap-2 px-3 py-2.5 border-b border-[#272729]">
                  <Search className="w-3.5 h-3.5 text-text-muted" />
                  <input
                    autoFocus
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search demo projects, tasks, hackathons..."
                    className="flex-1 bg-transparent text-xs text-white placeholder:text-text-muted focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setSearchOpen(false)}
                    className="text-text-muted hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="divide-y divide-[#1f1f22] text-xs">
                  {(
                    [
                      ["Project", "void-core", "projects"],
                      ["Research", "CapBAC & DAG Inheritance", "researches"],
                      ["Competition", "Deck the Pixels", "competitions"],
                      ["Task", "Wire round-wise deadline urgency pills", "tasks"],
                      ["Agent", "Ask Void", "void"],
                    ] as [string, string, DemoSection][]
                  )
                    .filter(([, title]) =>
                      title.toLowerCase().includes(searchQuery.toLowerCase())
                    )
                    .map(([cat, title, target]) => (
                      <button
                        key={title}
                        type="button"
                        onClick={() => {
                          setSection(target);
                          setSearchOpen(false);
                        }}
                        className="w-full px-3 py-2 flex items-center justify-between hover:bg-[#1c1c1f] text-left"
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded border border-[#272729] bg-[#0d0d0f] text-text-muted">
                            {cat}
                          </span>
                          <span className="text-white">{title}</span>
                        </div>
                        <ArrowRight className="w-3 h-3 text-text-muted" />
                      </button>
                    ))}
                </div>
              </div>
            </div>
          )}

          {/* Demo Expanded Sticky Note Modal (VOID Dark Theme) */}
          {expandedSticky && (
            <div
              className="absolute inset-0 z-30 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
              onClick={() => setExpandedSticky(null)}
            >
              <div
                className="w-full max-w-md rounded-[10px] border border-[#272729] bg-[#141416] p-4 space-y-3 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between border-b border-[#272729] pb-2">
                  <span className="text-xs font-medium text-white">{expandedSticky.title}</span>
                  <button
                    type="button"
                    onClick={() => setExpandedSticky(null)}
                    className="text-text-muted hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="text-[10px] font-mono text-text-muted">
                  Created by @{expandedSticky.author}
                </div>
                <p className="text-xs text-text-secondary leading-relaxed">
                  {expandedSticky.desc}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
