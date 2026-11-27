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
  Plus,
  LogOut,
  Check,
} from "lucide-react";
import { WorkspaceProvider, useWorkspace } from "@/components/providers/workspace-provider";

function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, workspaces, activeWorkspace, loading, setActiveWorkspaceId, signOut } = useWorkspace();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [switcherOpen, setSwitcherOpen] = useState(false);

  const navItemClass = (href: string) => {
    const active = href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(href);
    return `flex items-center gap-2.5 px-2 py-1.5 rounded-[6px] transition-colors ${
      active
        ? "bg-surface-secondary text-text-primary font-medium"
        : "text-text-secondary hover:bg-surface-hover hover:text-text-primary"
    }`;
  };

  const initial = user?.display_name?.charAt(0).toUpperCase() || "V";

  return (
    <div className="min-h-screen bg-canvas text-text-primary flex flex-col font-sans">
      {/* Top Application Bar */}
      <header className="h-12 border-b border-border-subtle bg-surface-primary px-4 flex items-center justify-between z-20 flex-shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-1.5 rounded-[4px] text-text-muted hover:text-text-primary hover:bg-surface-secondary transition-colors"
            aria-label="Toggle sidebar"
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

          {/* Live Workspace Switcher */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setSwitcherOpen((o) => !o)}
              className="flex items-center gap-1.5 px-2 py-1 rounded-[4px] hover:bg-surface-secondary cursor-pointer text-xs font-medium text-text-secondary hover:text-text-primary transition-colors"
            >
              <span>{loading ? "Loading..." : activeWorkspace?.name || "Workspace"}</span>
              <ChevronDown className="w-3 h-3 text-text-muted" />
            </button>

            {switcherOpen && (
              <div className="absolute left-0 mt-1.5 w-60 rounded-[8px] border border-border-primary bg-surface-elevated shadow-elevation-modal py-1.5 z-50">
                <div className="px-3 py-1 text-[10px] font-mono uppercase tracking-wider text-text-muted">
                  Workspaces
                </div>
                {workspaces.map((ws) => (
                  <button
                    key={ws.id}
                    type="button"
                    onClick={() => {
                      setActiveWorkspaceId(ws.id);
                      setSwitcherOpen(false);
                    }}
                    className="w-full px-3 py-1.5 text-left text-xs flex items-center justify-between hover:bg-surface-hover text-text-primary"
                  >
                    <span className="truncate">{ws.name}</span>
                    {ws.id === activeWorkspace?.id && (
                      <Check className="w-3.5 h-3.5 text-semantic-success flex-shrink-0" />
                    )}
                  </button>
                ))}
                {!user?.is_private_member && (
                  <div className="mt-1 pt-1 border-t border-border-subtle">
                    <Link
                      href="/onboarding/workspace"
                      onClick={() => setSwitcherOpen(false)}
                      className="w-full px-3 py-1.5 text-xs flex items-center gap-2 text-text-secondary hover:text-text-primary hover:bg-surface-hover"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Create new workspace</span>
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Center / Search Cmd+K */}
        <div className="hidden sm:flex items-center gap-2 bg-surface-secondary/70 border border-border-subtle rounded-[6px] px-3 py-1 text-xs text-text-muted w-72 justify-between cursor-pointer hover:border-border-strong transition-colors">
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
          <button className="p-1.5 text-text-muted hover:text-text-primary transition-colors relative" aria-label="Notifications">
            <Bell className="w-4 h-4" />
          </button>
          <div
            title={user?.display_name || "User"}
            className="w-6 h-6 rounded-full bg-surface-elevated border border-border-primary flex items-center justify-center text-[11px] font-mono font-medium text-text-primary"
          >
            {initial}
          </div>
          <button
            type="button"
            onClick={signOut}
            title="Sign out"
            className="p-1.5 rounded-[4px] text-text-muted hover:text-text-primary hover:bg-surface-secondary transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Workspace Tri-Pane Body */}
      <div className="flex flex-1 overflow-hidden">
        {sidebarOpen && (
          <aside className="w-60 border-r border-border-subtle bg-surface-primary p-3 flex flex-col justify-between flex-shrink-0 text-[13px]">
            <div className="space-y-5">
              {/* Personal Scope */}
              <div>
                <div className="text-[11px] font-medium text-text-muted uppercase tracking-wider px-2 mb-1.5">
                  Personal
                </div>
                <div className="space-y-0.5">
                  <Link href="/dashboard" className={navItemClass("/dashboard")}>
                    <Layers className="w-4 h-4 text-text-secondary" />
                    <span>Today & Command</span>
                  </Link>
                  <Link href="/dashboard/tasks" className={navItemClass("/dashboard/tasks")}>
                    <CheckSquare className="w-4 h-4 text-text-muted" />
                    <span>Tasks & Issues</span>
                  </Link>
                  <Link href="/dashboard/calendar" className={navItemClass("/dashboard/calendar")}>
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
                  <Link href="/dashboard/projects" className={navItemClass("/dashboard/projects")}>
                    <FolderKanban className="w-4 h-4 text-text-muted" />
                    <span>Projects</span>
                  </Link>
                  <Link href="/dashboard/competitions" className={navItemClass("/dashboard/competitions")}>
                    <Trophy className="w-4 h-4 text-text-muted" />
                    <span>Hackathons & Events</span>
                  </Link>
                </div>
              </div>

              {/* Management Scope */}
              <div>
                <div className="text-[11px] font-medium text-text-muted uppercase tracking-wider px-2 mb-1.5">
                  Management
                </div>
                <div className="space-y-0.5">
                  <Link href="/dashboard/members" className={navItemClass("/dashboard/members")}>
                    <Users className="w-4 h-4 text-text-muted" />
                    <span>Members & Private IDs</span>
                  </Link>
                  <Link href="/dashboard/settings" className={navItemClass("/dashboard/settings")}>
                    <Settings className="w-4 h-4 text-text-muted" />
                    <span>Settings & CapBAC</span>
                  </Link>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-border-subtle text-[11px] text-text-muted font-mono flex items-center justify-between">
              <span className="truncate">{user?.display_name || "Connecting..."}</span>
              <span className="w-2 h-2 rounded-full bg-semantic-success flex-shrink-0" />
            </div>
          </aside>
        )}

        <main className="flex-1 overflow-y-auto bg-surface-secondary/20 p-8">
          <div className="max-w-5xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <WorkspaceProvider>
      <DashboardShell>{children}</DashboardShell>
    </WorkspaceProvider>
  );
}
