"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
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
  UserCircle,
  Bot,
  BookOpen,
  Compass,
  Activity,
  MessageSquare,
} from "lucide-react";
import { WorkspaceProvider, useWorkspace } from "@/components/providers/workspace-provider";
import { CommandSearchModal } from "@/components/search/command-search-modal";
import { ApiClient } from "@/lib/api";

interface NotificationItem {
  id: string;
  title: string;
  body?: string | null;
  resource_type?: string | null;
  resource_id?: string | null;
  is_read: boolean;
  created_at: string;
}

function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, workspaces, activeWorkspace, loading, setActiveWorkspaceId, signOut } = useWorkspace();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const loadNotifications = useCallback(async () => {
    if (!user) return;
    const qs = activeWorkspace ? `?workspace_id=${activeWorkspace.id}` : "";
    const res = await ApiClient.request<NotificationItem[]>(`/notifications${qs}`);
    if (res.success && res.data) {
      setNotifications(res.data);
    }
  }, [user, activeWorkspace]);

  useEffect(() => {
    loadNotifications();
    if (!user) return;
    const timer = setInterval(loadNotifications, 30000);
    return () => clearInterval(timer);
  }, [loadNotifications, user]);

  useEffect(() => {
    if (!user) return;
    const ping = () => {
      ApiClient.request("/chat/presence/heartbeat", { method: "POST" });
    };
    ping();
    const hb = setInterval(ping, 25000);
    return () => clearInterval(hb);
  }, [user]);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const markNotificationRead = async (notif: NotificationItem) => {
    if (!notif.is_read) {
      await ApiClient.request(`/notifications/${notif.id}/read`, { method: "POST" });
      setNotifications((prev) =>
        prev.map((n) => (n.id === notif.id ? { ...n, is_read: true } : n))
      );
    }
    setNotifOpen(false);
    if (notif.resource_type === "competition" && notif.resource_id) {
      router.push(`/dashboard/competitions/${notif.resource_id}`);
    } else if (notif.resource_type === "project" && notif.resource_id) {
      router.push(`/dashboard/projects/${notif.resource_id}`);
    } else if (notif.resource_type === "chat" && notif.resource_id) {
      router.push(`/dashboard/chat?thread=${notif.resource_id}`);
    } else {
      router.push("/dashboard/calendar");
    }
  };

  const markAllRead = async () => {
    const qs = activeWorkspace ? `?workspace_id=${activeWorkspace.id}` : "";
    const res = await ApiClient.request(`/notifications/read-all${qs}`, { method: "POST" });
    if (res.success) {
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    }
  };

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
    <div className="min-h-[100dvh] md:h-screen md:overflow-hidden bg-canvas text-text-primary flex flex-col font-sans">
      {/* Top Application Bar */}
      <header className="sticky top-0 h-12 border-b border-border-subtle bg-surface-primary/95 backdrop-blur-md px-3 sm:px-4 flex items-center justify-between gap-2 z-50 flex-shrink-0">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-1.5 rounded-[4px] text-text-muted hover:text-text-primary hover:bg-surface-secondary transition-colors shrink-0"
            aria-label="Toggle sidebar"
          >
            {sidebarOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeft className="w-4 h-4" />}
          </button>

          <Link href="/" className="flex items-center gap-2 font-bold text-sm tracking-tight text-text-primary hover:opacity-80 transition-opacity shrink-0">
            <div className="w-4 h-4 rounded-[2px] bg-text-primary flex items-center justify-center">
              <div className="w-1.5 h-1.5 bg-canvas rounded-[0.5px]" />
            </div>
            <span>void</span>
          </Link>

          <div className="h-4 w-[1px] bg-border-primary mx-0.5 sm:mx-1 shrink-0" />

          {/* Live Workspace Switcher */}
          <div className="relative min-w-0">
            <button
              type="button"
              onClick={() => setSwitcherOpen((o) => !o)}
              className="flex items-center gap-1.5 px-2 py-1 rounded-[4px] hover:bg-surface-secondary cursor-pointer text-xs font-medium text-text-secondary hover:text-text-primary transition-colors max-w-full"
            >
              <span className="truncate max-w-[130px] sm:max-w-[260px] md:max-w-none">
                {loading
                  ? "Loading..."
                  : activeWorkspace
                  ? `${activeWorkspace.name} (${activeWorkspace.my_role || "member"})`
                  : "Workspace"}
              </span>
              <ChevronDown className="w-3 h-3 text-text-muted shrink-0" />
            </button>

            {switcherOpen && (
              <div className="absolute left-0 mt-1.5 w-72 rounded-[8px] border border-border-primary bg-surface-elevated shadow-elevation-modal py-1.5 z-50">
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
                    className="w-full px-3 py-1.5 text-left text-xs flex items-center justify-between hover:bg-surface-hover text-text-primary gap-2"
                  >
                    <span className="truncate">
                      {ws.name}{" "}
                      <span className="font-mono text-[11px] text-text-muted">
                        ({ws.my_role || "member"})
                      </span>
                    </span>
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
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="hidden sm:flex items-center gap-2 bg-surface-secondary/70 border border-border-subtle rounded-[6px] px-3 py-1 text-xs text-text-muted w-72 justify-between cursor-pointer hover:border-border-strong hover:text-text-secondary transition-colors"
        >
          <div className="flex items-center gap-2">
            <Search className="w-3.5 h-3.5" />
            <span>Search workspace...</span>
          </div>
          <span className="font-mono text-[10px] bg-surface-primary px-1.5 py-0.5 rounded border border-border-subtle">
            ⌘K
          </span>
        </button>

        {/* User / Notifications */}
        <div className="flex items-center gap-2 sm:gap-3 relative">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="sm:hidden p-1.5 text-text-muted hover:text-text-primary transition-colors"
            aria-label="Search workspace"
          >
            <Search className="w-4 h-4" />
          </button>
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                const next = !notifOpen;
                setNotifOpen(next);
                if (next) loadNotifications();
              }}
              className="p-1.5 text-text-muted hover:text-text-primary transition-colors relative"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-semantic-warning" />
              )}
            </button>
            {notifOpen && (
              <div className="absolute right-0 mt-1.5 w-80 rounded-[8px] border border-border-primary bg-surface-elevated shadow-elevation-modal py-2 z-50">
                <div className="px-3 pb-1.5 border-b border-border-subtle flex items-center justify-between">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-text-muted">
                    Notifications {unreadCount > 0 ? `(${unreadCount})` : ""}
                  </span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllRead}
                      className="text-[11px] font-mono text-text-secondary hover:text-text-primary"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-border-subtle">
                  {notifications.length === 0 ? (
                    <div className="px-3 py-5 text-center text-xs text-text-muted font-mono">
                      No notifications yet.
                    </div>
                  ) : (
                    notifications.slice(0, 10).map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => markNotificationRead(n)}
                        className="w-full px-3 py-2 text-left hover:bg-surface-hover transition-colors flex items-start gap-2"
                      >
                        <span
                          className={`mt-1.5 w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                            n.is_read ? "bg-transparent" : "bg-text-primary"
                          }`}
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-text-primary truncate">
                            {n.title}
                          </div>
                          <div className="text-[11px] text-text-muted line-clamp-2 mt-0.5">
                            {n.body}
                          </div>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
          <Link
            href="/dashboard/profile"
            title={`${user?.display_name || "User"} — My Profile`}
            className="w-6 h-6 rounded-full bg-surface-elevated border border-border-primary hover:border-border-strong flex items-center justify-center text-[11px] font-mono font-medium text-text-primary transition-colors"
          >
            {initial}
          </Link>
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
      <div className="flex flex-1 min-h-0 md:overflow-hidden relative">
        {sidebarOpen && (
          <div
            className="fixed inset-0 top-12 z-40 bg-black/60 backdrop-blur-[2px] md:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
        <aside
          aria-hidden={!sidebarOpen}
          className={`fixed top-12 bottom-0 left-0 z-50 w-64 border-r border-border-subtle bg-surface-primary transition-transform duration-200 ease-out md:static md:top-auto md:bottom-auto md:z-auto md:translate-x-0 md:flex-shrink-0 md:overflow-hidden md:transition-all ${
            sidebarOpen
              ? "translate-x-0 pointer-events-auto md:w-60 md:opacity-100"
              : "-translate-x-full pointer-events-none md:w-0 md:opacity-0 md:border-r-0"
          }`}
        >
          <div className="w-64 md:w-60 h-full p-3 flex flex-col justify-between overflow-y-auto text-xs">
            <div className="space-y-5">
              {/* Personal Scope */}
              <div>
                <div className="text-sm font-semibold text-white tracking-wide px-2 mb-2">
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
                  <Link href="/dashboard/ai" className={navItemClass("/dashboard/ai")}>
                    <Bot className="w-4 h-4 text-text-muted" />
                    <span>Void Agent</span>
                  </Link>
                  <Link href="/dashboard/profile" className={navItemClass("/dashboard/profile")}>
                    <UserCircle className="w-4 h-4 text-text-muted" />
                    <span>My Profile</span>
                  </Link>
                </div>
              </div>

              {/* Workspace Scope */}
              <div>
                <div className="text-sm font-semibold text-white tracking-wide px-2 mb-2">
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
                  <Link href="/dashboard/researches" className={navItemClass("/dashboard/researches")}>
                    <BookOpen className="w-4 h-4 text-text-muted" />
                    <span>Researches</span>
                  </Link>
                  <Link href="/dashboard/discover" className={navItemClass("/dashboard/discover")}>
                    <Compass className="w-4 h-4 text-text-muted" />
                    <span>Discover</span>
                  </Link>
                  <Link href="/dashboard/chat" className={navItemClass("/dashboard/chat")}>
                    <MessageSquare className="w-4 h-4 text-text-muted" />
                    <span>Chat</span>
                  </Link>
                  <Link href="/dashboard/ai-usage" className={navItemClass("/dashboard/ai-usage")}>
                    <Activity className="w-4 h-4 text-text-muted" />
                    <span>AI Usage & Quotas</span>
                  </Link>
                </div>
              </div>

              {/* Management Scope */}
              <div>
                <div className="text-sm font-semibold text-white tracking-wide px-2 mb-2">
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
          </div>
        </aside>

        <main className="flex-1 min-w-0 md:overflow-y-auto bg-surface-secondary/20 p-4 sm:p-6 md:p-8">
          <div className="max-w-5xl mx-auto">{children}</div>
        </main>
      </div>

      <CommandSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        workspaceId={activeWorkspace?.id}
        workspaceName={activeWorkspace?.name}
      />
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
