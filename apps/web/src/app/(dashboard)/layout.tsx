"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FolderKanban,
  Trophy,
  CheckSquare,
  Calendar,
  Layers,
  Settings,
  Users,
  Search,
  Bell,
  PanelLeftClose,
  PanelLeft,
  ChevronDown,
} from "lucide-react";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <div className="min-h-screen bg-canvas text-text-primary flex flex-col font-sans">
      {/* Top Application Bar */}
      <header className="h-12 border-b border-border-subtle bg-surface-primary px-4 flex items-center justify-between z-20 flex-shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-1.5 rounded-[4px] text-text-muted hover:text-text-primary hover:bg-surface-secondary transition-colors"
          >
            {sidebarOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeft className="w-4 h-4" />}
          </button>

          <Link href="/dashboard" className="flex items-center gap-2 font-bold text-sm tracking-tight text-text-primary">
            <div className="w-4 h-4 rounded-[2px] bg-text-primary flex items-center justify-center">
              <div className="w-1.5 h-1.5 bg-canvas rounded-[0.5px]" />
            </div>
            <span>void</span>
          </Link>

          <div className="h-4 w-[1px] bg-border-primary mx-1" />

          {/* Workspace Switcher */}
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-[4px] hover:bg-surface-secondary cursor-pointer text-xs font-medium text-text-secondary">
            <span>Engineering</span>
            <ChevronDown className="w-3 h-3 text-text-muted" />
          </div>
        </div>

        {/* Center / Search Cmd+K */}
        <div className="flex items-center gap-2 bg-surface-secondary/70 border border-border-subtle rounded-[6px] px-3 py-1 text-xs text-text-muted w-72 justify-between cursor-pointer hover:border-border-strong transition-colors">
          <div className="flex items-center gap-2">
            <Search className="w-3.5 h-3.5" />
            <span>Search workspace...</span>
          </div>
          <span className="font-mono text-[10px] bg-surface-primary px-1.5 py-0.5 rounded border border-border-subtle">
            ⌘K
          </span>
        </div>

        {/* User / Notifications */}
        <div className="flex items-center gap-3">
          <button className="p-1.5 text-text-muted hover:text-text-primary transition-colors relative">
            <Bell className="w-4 h-4" />
            <span className="w-1.5 h-1.5 rounded-full bg-semantic-accent absolute top-1 right-1" />
          </button>
          <div className="w-6 h-6 rounded-full bg-surface-elevated border border-border-primary flex items-center justify-center text-[11px] font-mono font-medium text-text-primary">
            R
          </div>
        </div>
      </header>

      {/* Workspace Tri-Pane Body */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Navigation Sidebar */}
        {sidebarOpen && (
          <aside className="w-60 border-r border-border-subtle bg-surface-primary p-3 flex flex-col justify-between flex-shrink-0 text-[13px]">
            <div className="space-y-5">
              {/* Personal Scope */}
              <div>
                <div className="text-[11px] font-medium text-text-muted uppercase tracking-wider px-2 mb-1.5">
                  Personal
                </div>
                <div className="space-y-0.5">
                  <Link
                    href="/dashboard"
                    className="flex items-center gap-2.5 px-2 py-1.5 rounded-[6px] bg-surface-secondary text-text-primary font-medium"
                  >
                    <Layers className="w-4 h-4 text-text-secondary" />
                    <span>Today & Command</span>
                  </Link>
                  <Link
                    href="/dashboard/tasks"
                    className="flex items-center gap-2.5 px-2 py-1.5 rounded-[6px] text-text-secondary hover:bg-surface-hover hover:text-text-primary transition-colors"
                  >
                    <CheckSquare className="w-4 h-4 text-text-muted" />
                    <span>My Assignments</span>
                  </Link>
                  <Link
                    href="/dashboard/calendar"
                    className="flex items-center gap-2.5 px-2 py-1.5 rounded-[6px] text-text-secondary hover:bg-surface-hover hover:text-text-primary transition-colors"
                  >
                    <Calendar className="w-4 h-4 text-text-muted" />
                    <span>Calendar & Deadlines</span>
                  </Link>
                </div>
              </div>

              {/* Workspace Scope */}
              <div>
                <div className="text-[11px] font-medium text-text-muted uppercase tracking-wider px-2 mb-1.5">
                  Workspace
                </div>
                <div className="space-y-0.5">
                  <Link
                    href="/dashboard/projects"
                    className="flex items-center gap-2.5 px-2 py-1.5 rounded-[6px] text-text-secondary hover:bg-surface-hover hover:text-text-primary transition-colors"
                  >
                    <FolderKanban className="w-4 h-4 text-text-muted" />
                    <span>Projects</span>
                  </Link>
                  <Link
                    href="/dashboard/competitions"
                    className="flex items-center gap-2.5 px-2 py-1.5 rounded-[6px] text-text-secondary hover:bg-surface-hover hover:text-text-primary transition-colors"
                  >
                    <Trophy className="w-4 h-4 text-text-muted" />
                    <span>Hackathons & Events</span>
                  </Link>
                </div>
              </div>

              {/* Settings Scope */}
              <div>
                <div className="text-[11px] font-medium text-text-muted uppercase tracking-wider px-2 mb-1.5">
                  Management
                </div>
                <div className="space-y-0.5">
                  <Link
                    href="/dashboard/members"
                    className="flex items-center gap-2.5 px-2 py-1.5 rounded-[6px] text-text-secondary hover:bg-surface-hover hover:text-text-primary transition-colors"
                  >
                    <Users className="w-4 h-4 text-text-muted" />
                    <span>Members & Private IDs</span>
                  </Link>
                  <Link
                    href="/dashboard/settings"
                    className="flex items-center gap-2.5 px-2 py-1.5 rounded-[6px] text-text-secondary hover:bg-surface-hover hover:text-text-primary transition-colors"
                  >
                    <Settings className="w-4 h-4 text-text-muted" />
                    <span>Settings & CapBAC</span>
                  </Link>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-border-subtle text-[11px] text-text-muted font-mono flex items-center justify-between">
              <span>DB: Supabase PG</span>
              <span className="w-2 h-2 rounded-full bg-semantic-success" />
            </div>
          </aside>
        )}

        {/* Main Application Canvas */}
        <main className="flex-1 overflow-y-auto bg-surface-secondary/20 p-8">
          <div className="max-w-5xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}
