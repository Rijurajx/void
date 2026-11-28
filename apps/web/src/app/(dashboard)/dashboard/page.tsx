"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import {
  FolderKanban,
  CheckCircle2,
  Plus,
  ArrowRight,
  Circle,
  AlertTriangle,
  CalendarClock,
  Trophy,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { WaveformLoader } from "@/components/ui/waveform-loader";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { ApiClient } from "@/lib/api";
import { getDeadlineUrgency } from "@/lib/deadlines";

interface ProjectItem {
  id: string;
  name: string;
  slug: string;
  status: string;
  priority: string;
  short_description?: string;
}

interface TaskItem {
  id: string;
  project_id?: string | null;
  project_name?: string | null;
  competition_id?: string | null;
  competition_name?: string | null;
  title: string;
  status: string;
  priority: string;
  due_date?: string | null;
  assignee_id?: string | null;
  created_by?: string;
  created_at?: string;
}

interface CompetitionItem {
  id: string;
  name: string;
  organizer?: string;
  status: string;
  format: string;
  submission_deadline?: string | null;
}

interface ProjectedDeadlineItem {
  id: string;
  title: string;
  source_type: string;
  start_at: string;
  url?: string | null;
}

interface ConflictWarning {
  kind: string;
  severity: string;
  title: string;
  description: string;
}

export default function DashboardPage() {
  const { user, activeWorkspace, loading: wsLoading } = useWorkspace();
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [competitions, setCompetitions] = useState<CompetitionItem[]>([]);
  const [compDeadlines, setCompDeadlines] = useState<ProjectedDeadlineItem[]>([]);
  const [conflicts, setConflicts] = useState<ConflictWarning[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!activeWorkspace) return;
    setLoadingData(true);
    try {
      const [projRes, taskRes, compRes, dlRes, confRes] = await Promise.all([
        ApiClient.request<ProjectItem[]>(`/projects?workspace_id=${activeWorkspace.id}`),
        ApiClient.request<TaskItem[]>(`/tasks?workspace_id=${activeWorkspace.id}`),
        ApiClient.request<CompetitionItem[]>(`/competitions?workspace_id=${activeWorkspace.id}`),
        ApiClient.request<ProjectedDeadlineItem[]>(
          `/calendar/deadlines?workspace_id=${activeWorkspace.id}`
        ),
        ApiClient.request<ConflictWarning[]>(
          `/calendar/intelligence/conflicts?workspace_id=${activeWorkspace.id}`
        ),
      ]);
      if (projRes.success && projRes.data) setProjects(projRes.data);
      if (taskRes.success && taskRes.data) setTasks(taskRes.data);
      if (compRes.success && compRes.data) setCompetitions(compRes.data);
      if (dlRes.success && dlRes.data) setCompDeadlines(dlRes.data);
      if (confRes.success && confRes.data) setConflicts(confRes.data);
    } finally {
      setLoadingData(false);
    }
  }, [activeWorkspace]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const upcomingDeadlines = useMemo(() => {
    const taskDeadlines: ProjectedDeadlineItem[] = tasks
      .filter((t) => t.due_date && !["done", "cancelled"].includes(t.status))
      .map((t) => ({
        id: `task-dl:${t.id}`,
        title: t.title,
        source_type: "task",
        start_at: t.due_date!,
        url: t.project_id
          ? `/dashboard/projects/${t.project_id}`
          : t.competition_id
          ? `/dashboard/competitions/${t.competition_id}`
          : "/dashboard/tasks",
      }));

    return [...compDeadlines, ...taskDeadlines].sort(
      (a, b) => new Date(a.start_at).getTime() - new Date(b.start_at).getTime()
    );
  }, [compDeadlines, tasks]);

  const myTasks = useMemo(() => {
    if (!user) return tasks;
    const mine = tasks.filter(
      (t) => t.assignee_id === user.id || (!t.assignee_id && t.created_by === user.id)
    );
    return [...mine].sort((a, b) => {
      const ta = a.created_at ? new Date(a.created_at).getTime() : 0;
      const tb = b.created_at ? new Date(b.created_at).getTime() : 0;
      return tb - ta;
    });
  }, [tasks, user]);

  const updateTaskStatus = async (task: TaskItem, nextStatus: string) => {
    setActionError(null);
    const prevStatus = task.status;
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t)));
    const res = await ApiClient.request(`/tasks/${task.id}`, {
      method: "PATCH",
      body: JSON.stringify({ status: nextStatus }),
    });
    if (!res.success) {
      setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, status: prevStatus } : t)));
      setActionError(res.error?.message || "You do not have permission to modify this task.");
    }
  };

  const toggleTask = async (task: TaskItem) => {
    const nextStatus = task.status === "done" ? "not_started" : "done";
    await updateTaskStatus(task, nextStatus);
  };

  if (wsLoading || !activeWorkspace) {
    return (
      <div className="py-16 flex justify-center">
        <WaveformLoader label="Loading workspace command center..." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Welcome & Quick Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-5 border-b border-border-subtle">
        <div>
          <h1 className="text-2xl font-medium tracking-tight text-text-primary">
            Today&apos;s Command Center
          </h1>
          <p className="text-xs text-text-muted mt-1 font-mono">
            {activeWorkspace.name} · {tasks.length} tasks · {upcomingDeadlines.length} deadlines ·{" "}
            {projects.length} projects · {competitions.length} competitions
          </p>
        </div>
        {["owner", "co_owner", "admin"].includes(activeWorkspace.my_role || "") && (
          <div className="flex items-center gap-2">
            <Link href="/dashboard/projects">
              <Button size="sm" variant="secondary" className="gap-1.5">
                <Plus className="w-3.5 h-3.5" />
                <span>New Project</span>
              </Button>
            </Link>
            <Link href="/dashboard/tasks">
              <Button size="sm" variant="primary" className="gap-1.5">
                <Plus className="w-3.5 h-3.5" />
                <span>New Task</span>
              </Button>
            </Link>
          </div>
        )}
      </div>

      {actionError && (
        <div className="p-3 rounded-[8px] bg-semantic-danger/10 border border-semantic-danger/30 text-xs text-semantic-danger">
          {actionError}
        </div>
      )}

      {conflicts.length > 0 && (
        <div className="p-3.5 rounded-[10px] border border-border-primary bg-surface-primary flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-semantic-warning mt-0.5 flex-shrink-0" />
            <div>
              <div className="text-xs font-medium text-text-primary">
                {conflicts.length} schedule conflict{conflicts.length > 1 ? "s" : ""} or overdue alert
                {conflicts.length > 1 ? "s" : ""}
              </div>
              <div className="text-[11px] text-text-muted mt-0.5">
                {conflicts[0].title} — {conflicts[0].description}
              </div>
            </div>
          </div>
          <Link href="/dashboard/calendar" className="flex-shrink-0">
            <Button size="sm" variant="secondary" className="gap-1.5">
              <span>Inspect Calendar</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </Link>
        </div>
      )}

      {/* 2x2 Fixed-Height Internally Scrollable Command Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Card 1: Member's Tasks */}
        <div className="h-[320px] p-5 rounded-[12px] border border-border-primary bg-surface-primary shadow-specular-top flex flex-col">
          <div className="flex items-center justify-between mb-3 flex-shrink-0">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-text-secondary" />
              <h2 className="text-sm font-medium text-text-primary">My Tasks</h2>
            </div>
            <Link
              href="/dashboard/tasks"
              className="text-xs font-mono text-text-muted hover:text-text-primary flex items-center gap-1"
            >
              <span>View all</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-1.5">
            {loadingData ? (
              <div className="text-xs text-text-muted font-mono py-4">Loading tasks...</div>
            ) : myTasks.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center border border-dashed border-border-subtle rounded-[8px] p-4">
                <p className="text-xs text-text-muted mb-2">No tasks assigned to you yet.</p>
                <Link href="/dashboard/tasks">
                  <Button size="sm" variant="secondary">
                    Open Tasks
                  </Button>
                </Link>
              </div>
            ) : (
              myTasks.map((t) => (
                <div
                  key={t.id}
                  className="px-3 py-2 rounded-[6px] border border-border-subtle bg-surface-secondary/30 hover:bg-surface-secondary transition-colors flex items-center justify-between gap-2"
                >
                  <button
                    type="button"
                    onClick={() => toggleTask(t)}
                    className="flex items-center gap-2.5 min-w-0 text-left"
                  >
                    {t.status === "done" ? (
                      <CheckCircle2 className="w-4 h-4 text-semantic-success flex-shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-text-muted hover:text-text-primary flex-shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div
                        className={`text-xs truncate ${
                          t.status === "done" ? "line-through text-text-muted" : "text-text-primary"
                        }`}
                      >
                        {t.title}
                      </div>
                      {(t.project_name || t.competition_name) && (
                        <div className="text-[10px] font-mono text-text-muted truncate">
                          {[t.project_name, t.competition_name].filter(Boolean).join(" · ")}
                        </div>
                      )}
                    </div>
                  </button>
                  <select
                    value={t.status === "todo" ? "not_started" : t.status}
                    onChange={(e) => updateTaskStatus(t, e.target.value)}
                    className="h-6 rounded-full bg-surface-primary border border-border-subtle px-2 text-[10px] font-mono text-text-secondary flex-shrink-0 focus:outline-none"
                  >
                    <option value="not_started">Not Started</option>
                    <option value="started">Started</option>
                    <option value="in_progress">In Progress</option>
                    <option value="blocked">Blocked</option>
                    <option value="review">In Review</option>
                    <option value="done">Done</option>
                  </select>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Card 2: Upcoming Deadlines */}
        <div className="h-[320px] p-5 rounded-[12px] border border-border-primary bg-surface-primary shadow-specular-top flex flex-col">
          <div className="flex items-center justify-between mb-3 flex-shrink-0">
            <div className="flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-text-secondary" />
              <h2 className="text-sm font-medium text-text-primary">Upcoming Deadlines</h2>
            </div>
            <Link
              href="/dashboard/calendar"
              className="text-xs font-mono text-text-muted hover:text-text-primary flex items-center gap-1"
            >
              <span>Calendar</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-2">
            {loadingData ? (
              <div className="text-xs text-text-muted font-mono py-4">Loading deadlines...</div>
            ) : upcomingDeadlines.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center border border-dashed border-border-subtle rounded-[8px] p-4">
                <p className="text-xs text-text-muted mb-2">No upcoming deadlines scheduled.</p>
                <Link href="/dashboard/calendar">
                  <Button size="sm" variant="secondary">
                    Open Calendar
                  </Button>
                </Link>
              </div>
            ) : (
              upcomingDeadlines.map((dl) => {
                const urgency = getDeadlineUrgency(dl.start_at);
                return (
                  <Link
                    key={dl.id}
                    href={dl.url || "/dashboard/calendar"}
                    className="p-2.5 rounded-[6px] border border-border-subtle bg-surface-secondary/40 hover:bg-surface-secondary transition-colors flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-text-primary truncate">
                        {dl.title}
                      </div>
                      <div className="text-[11px] font-mono text-text-muted mt-0.5 truncate">
                        {new Date(dl.start_at).toLocaleString()}
                      </div>
                    </div>
                    <span
                      className={`text-[10px] leading-none font-mono px-2 py-[3px] rounded-full flex-shrink-0 ${urgency.pillClassName}`}
                    >
                      {urgency.label}
                    </span>
                  </Link>
                );
              })
            )}
          </div>
        </div>

        {/* Card 3: Latest Projects */}
        <div className="h-[320px] p-5 rounded-[12px] border border-border-primary bg-surface-primary shadow-specular-top flex flex-col">
          <div className="flex items-center justify-between mb-3 flex-shrink-0">
            <div className="flex items-center gap-2">
              <FolderKanban className="w-4 h-4 text-text-secondary" />
              <h2 className="text-sm font-medium text-text-primary">Latest Projects</h2>
            </div>
            <Link
              href="/dashboard/projects"
              className="text-xs font-mono text-text-muted hover:text-text-primary flex items-center gap-1"
            >
              <span>View all</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-2">
            {loadingData ? (
              <div className="text-xs text-text-muted font-mono py-4">Loading projects...</div>
            ) : projects.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center border border-dashed border-border-subtle rounded-[8px] p-4">
                <p className="text-xs text-text-muted mb-2">
                  No projects in {activeWorkspace.name} yet.
                </p>
                <Link href="/dashboard/projects">
                  <Button size="sm" variant="secondary">
                    Open Projects
                  </Button>
                </Link>
              </div>
            ) : (
              projects.map((p) => (
                <Link
                  key={p.id}
                  href={`/dashboard/projects/${p.id}`}
                  className="p-3 rounded-[6px] border border-border-subtle bg-surface-secondary/40 hover:bg-surface-secondary transition-colors flex items-center justify-between"
                >
                  <div className="min-w-0 pr-3">
                    <div className="font-medium text-xs text-text-primary truncate">{p.name}</div>
                    <div className="text-[11px] text-text-muted font-mono mt-0.5 truncate">
                      /{p.slug} · {p.priority} priority
                    </div>
                  </div>
                  <span className="text-[11px] font-mono text-text-secondary capitalize flex-shrink-0">
                    {p.status}
                  </span>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Card 4: Latest Hackathons */}
        <div className="h-[320px] p-5 rounded-[12px] border border-border-primary bg-surface-primary shadow-specular-top flex flex-col">
          <div className="flex items-center justify-between mb-3 flex-shrink-0">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-text-secondary" />
              <h2 className="text-sm font-medium text-text-primary">Latest Hackathons</h2>
            </div>
            <Link
              href="/dashboard/competitions"
              className="text-xs font-mono text-text-muted hover:text-text-primary flex items-center gap-1"
            >
              <span>View all</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-2">
            {loadingData ? (
              <div className="text-xs text-text-muted font-mono py-4">Loading hackathons...</div>
            ) : competitions.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center border border-dashed border-border-subtle rounded-[8px] p-4">
                <p className="text-xs text-text-muted mb-2">
                  No hackathons or competitions tracked yet.
                </p>
                <Link href="/dashboard/competitions">
                  <Button size="sm" variant="secondary">
                    Open Competitions
                  </Button>
                </Link>
              </div>
            ) : (
              competitions.map((c) => {
                const urgency = c.submission_deadline
                  ? getDeadlineUrgency(c.submission_deadline)
                  : null;
                return (
                  <Link
                    key={c.id}
                    href={`/dashboard/competitions/${c.id}`}
                    className="p-3 rounded-[6px] border border-border-subtle bg-surface-secondary/40 hover:bg-surface-secondary transition-colors flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-xs text-text-primary truncate">{c.name}</div>
                      <div className="text-[11px] text-text-muted font-mono mt-0.5 truncate">
                        {c.organizer || "Independent"} · {c.status.replace(/_/g, " ")}
                      </div>
                    </div>
                    {urgency ? (
                      <span
                        className={`text-[10px] leading-none font-mono px-2 py-[3px] rounded-full flex-shrink-0 ${urgency.pillClassName}`}
                      >
                        {urgency.label}
                      </span>
                    ) : (
                      <span className="text-[11px] font-mono text-text-muted capitalize flex-shrink-0">
                        {c.format}
                      </span>
                    )}
                  </Link>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
