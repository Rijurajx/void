"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  FolderKanban,
  Plus,
  Trash2,
  Trophy,
  User as UserIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { WaveformLoader } from "@/components/ui/waveform-loader";
import { DateTimePicker } from "@/components/ui/date-time-picker";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { ApiClient } from "@/lib/api";

interface TaskItem {
  id: string;
  workspace_id: string;
  project_id?: string | null;
  project_name?: string | null;
  competition_id?: string | null;
  competition_name?: string | null;
  title: string;
  description?: string | null;
  status: string;
  priority: string;
  due_date?: string | null;
  assignee_id?: string | null;
  assignee_name?: string | null;
  created_by: string;
  created_at: string;
}

interface ProjectOption {
  id: string;
  name: string;
}

interface CompetitionOption {
  id: string;
  name: string;
}

interface ResourceMember {
  user_id: string;
  display_name: string;
  email?: string;
  role: string;
}

interface WorkspaceMember {
  user_id: string;
  display_name?: string;
  email?: string;
  role: string;
}

const TASK_STATUSES: { value: string; label: string }[] = [
  { value: "not_started", label: "Not Started" },
  { value: "started", label: "Started" },
  { value: "in_progress", label: "In Progress" },
  { value: "blocked", label: "Blocked" },
  { value: "review", label: "In Review" },
  { value: "done", label: "Done" },
];

function formatStatusLabel(st: string): string {
  if (st === "todo") return "Not Started";
  const found = TASK_STATUSES.find((s) => s.value === st);
  return found ? found.label : st.replace(/_/g, " ");
}

function statusPillClass(st: string): string {
  if (st === "done")
    return "bg-semantic-success/15 text-semantic-success border border-semantic-success/30";
  if (st === "blocked")
    return "bg-semantic-danger/15 text-semantic-danger border border-semantic-danger/30";
  if (st === "started" || st === "in_progress" || st === "review")
    return "bg-semantic-warning/15 text-semantic-warning border border-semantic-warning/30";
  return "bg-surface-secondary text-text-secondary border border-border-subtle";
}

export default function TasksPage() {
  const { user, activeWorkspace } = useWorkspace();
  const isWsAdmin = ["owner", "co_owner", "admin"].includes(activeWorkspace?.my_role || "");

  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [competitions, setCompetitions] = useState<CompetitionOption[]>([]);
  const [wsMembers, setWsMembers] = useState<WorkspaceMember[]>([]);
  const [eligibleAssignees, setEligibleAssignees] = useState<{ user_id: string; label: string }[]>([]);

  const [viewMode, setViewMode] = useState<"by_member" | "all">("by_member");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create task form
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [projectId, setProjectId] = useState("");
  const [competitionId, setCompetitionId] = useState("");
  const [assigneeId, setAssigneeId] = useState("");
  const [priority, setPriority] = useState("medium");
  const [dueDate, setDueDate] = useState("");
  const [creating, setCreating] = useState(false);

  // Accordion state for Owner's Member -> Project/Hackathon -> Tasks hierarchy
  const [expandedMembers, setExpandedMembers] = useState<Record<string, boolean>>({});
  const [expandedContainers, setExpandedContainers] = useState<Record<string, boolean>>({});

  const fetchAll = useCallback(async () => {
    if (!activeWorkspace) return;
    const qs = statusFilter === "all" ? "" : `&status=${statusFilter}`;
    const taskEp = `/tasks?workspace_id=${activeWorkspace.id}${qs}`;
    const projEp = `/projects?workspace_id=${activeWorkspace.id}`;
    const compEp = `/competitions?workspace_id=${activeWorkspace.id}`;
    const memEp = `/workspaces/${activeWorkspace.id}/members`;

    const cachedTasks = ApiClient.getCached<TaskItem[]>(taskEp);
    const cachedProj = ApiClient.getCached<ProjectOption[]>(projEp);
    const cachedComp = ApiClient.getCached<CompetitionOption[]>(compEp);
    const cachedMem = ApiClient.getCached<WorkspaceMember[]>(memEp);
    if (cachedTasks) {
      setTasks(cachedTasks);
      if (cachedProj) setProjects(cachedProj);
      if (cachedComp) setCompetitions(cachedComp);
      if (cachedMem) setWsMembers(cachedMem);
      setLoading(false);
    } else {
      setLoading(true);
    }
    try {
      const [taskRes, projRes, compRes, memRes] = await Promise.all([
        ApiClient.request<TaskItem[]>(taskEp),
        ApiClient.request<ProjectOption[]>(projEp),
        ApiClient.request<CompetitionOption[]>(compEp),
        ApiClient.request<WorkspaceMember[]>(memEp),
      ]);
      if (taskRes.success && taskRes.data) setTasks(taskRes.data);
      if (projRes.success && projRes.data) setProjects(projRes.data);
      if (compRes.success && compRes.data) setCompetitions(compRes.data);
      if (memRes.success && memRes.data) setWsMembers(memRes.data);
    } finally {
      setLoading(false);
    }
  }, [activeWorkspace, statusFilter]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  // Dynamically load eligible assignees associated with selected Project and/or Hackathon + Owner/Self
  useEffect(() => {
    if (!activeWorkspace) return;
    let cancelled = false;

    const loadEligible = async () => {
      const map = new Map<string, string>();
      if (user) {
        map.set(user.id, `${user.display_name} (You)`);
      }
      for (const m of wsMembers) {
        if (["owner", "co_owner", "admin"].includes(m.role) && !map.has(m.user_id)) {
          map.set(m.user_id, `${m.display_name || m.email || "Admin"} (${m.role})`);
        }
      }

      const calls: Promise<void>[] = [];
      if (projectId) {
        calls.push(
          ApiClient.request<ResourceMember[]>(
            `/projects/${projectId}/members?workspace_id=${activeWorkspace.id}`
          ).then((res) => {
            if (res.success && res.data) {
              for (const rm of res.data) {
                if (!map.has(rm.user_id)) {
                  map.set(rm.user_id, `${rm.display_name} (${rm.role})`);
                }
              }
            }
          })
        );
      }
      if (competitionId) {
        calls.push(
          ApiClient.request<ResourceMember[]>(
            `/competitions/${competitionId}/members?workspace_id=${activeWorkspace.id}`
          ).then((res) => {
            if (res.success && res.data) {
              for (const rm of res.data) {
                if (!map.has(rm.user_id)) {
                  map.set(rm.user_id, `${rm.display_name} (${rm.role})`);
                }
              }
            }
          })
        );
      }

      await Promise.all(calls);
      if (!cancelled) {
        setEligibleAssignees(
          Array.from(map.entries()).map(([user_id, label]) => ({ user_id, label }))
        );
      }
    };

    loadEligible();
    return () => {
      cancelled = true;
    };
  }, [activeWorkspace, projectId, competitionId, wsMembers, user]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspace || !title.trim()) return;
    if (!projectId && !competitionId) {
      setError("Please select at least one Project or Hackathon for this task.");
      return;
    }
    setCreating(true);
    setError(null);
    try {
      const res = await ApiClient.request<TaskItem>("/tasks", {
        method: "POST",
        body: JSON.stringify({
          workspace_id: activeWorkspace.id,
          project_id: projectId || null,
          competition_id: competitionId || null,
          assignee_id: assigneeId || user?.id || null,
          title: title.trim(),
          description: description.trim() || null,
          status: "not_started",
          priority,
          due_date: dueDate || null,
        }),
      });
      if (!res.success) {
        setError(res.error?.message || "Failed to create task.");
        return;
      }
      setTitle("");
      setDescription("");
      setProjectId("");
      setCompetitionId("");
      setAssigneeId("");
      setDueDate("");
      setShowCreate(false);
      await fetchAll();
    } finally {
      setCreating(false);
    }
  };

  const updateTaskStatus = async (taskId: string, newStatus: string) => {
    setError(null);
    setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t)));
    const res = await ApiClient.request(`/tasks/${taskId}`, {
      method: "PATCH",
      body: JSON.stringify({ status: newStatus }),
    });
    if (!res.success) {
      setError(res.error?.message || "You do not have permission to update this task.");
      await fetchAll();
    }
  };

  const deleteTask = async (id: string) => {
    setError(null);
    const res = await ApiClient.request(`/tasks/${id}`, { method: "DELETE" });
    if (!res.success) {
      setError(res.error?.message || "You do not have permission to delete this task.");
      return;
    }
    await fetchAll();
  };

  // Group tasks for Owner: Member -> Projects & Hackathons -> Tasks
  const memberHierarchy = useMemo(() => {
    type ContainerBucket = {
      key: string;
      kind: "project" | "competition";
      name: string;
      href: string;
      tasks: TaskItem[];
    };
    type MemberGroup = {
      memberId: string;
      memberName: string;
      totalTasks: number;
      doneCount: number;
      inProgressCount: number;
      notStartedCount: number;
      containers: ContainerBucket[];
    };

    const byMember = new Map<string, { name: string; tasks: TaskItem[] }>();
    for (const t of tasks) {
      const mid = t.assignee_id || "unassigned";
      const mname =
        t.assignee_id === user?.id
          ? `${t.assignee_name || user?.display_name || "You"} (You)`
          : t.assignee_name || "Unassigned";
      const existing = byMember.get(mid) || { name: mname, tasks: [] };
      existing.tasks.push(t);
      byMember.set(mid, existing);
    }

    const groups: MemberGroup[] = [];
    for (const [memberId, entry] of byMember.entries()) {
      const containerMap = new Map<string, ContainerBucket>();
      for (const t of entry.tasks) {
        if (t.project_id) {
          const k = `project:${t.project_id}`;
          const bucket = containerMap.get(k) || {
            key: k,
            kind: "project",
            name: t.project_name || "Project",
            href: `/dashboard/projects/${t.project_id}`,
            tasks: [],
          };
          bucket.tasks.push(t);
          containerMap.set(k, bucket);
        }
        if (t.competition_id) {
          const k = `competition:${t.competition_id}`;
          const bucket = containerMap.get(k) || {
            key: k,
            kind: "competition",
            name: t.competition_name || "Hackathon",
            href: `/dashboard/competitions/${t.competition_id}`,
            tasks: [],
          };
          bucket.tasks.push(t);
          containerMap.set(k, bucket);
        }
      }

      const doneCount = entry.tasks.filter((t) => t.status === "done").length;
      const inProgressCount = entry.tasks.filter((t) =>
        ["started", "in_progress", "review", "blocked"].includes(t.status)
      ).length;
      const notStartedCount = entry.tasks.filter((t) =>
        ["not_started", "todo"].includes(t.status)
      ).length;

      groups.push({
        memberId,
        memberName: entry.name,
        totalTasks: entry.tasks.length,
        doneCount,
        inProgressCount,
        notStartedCount,
        containers: Array.from(containerMap.values()),
      });
    }

    return groups;
  }, [tasks, user]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-border-subtle">
        <div>
          <h1 className="text-xl font-medium tracking-tight text-text-primary">Tasks & Issues</h1>
          <p className="text-xs text-text-muted mt-1 font-mono">
            {activeWorkspace?.name} · {tasks.length} tasks
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isWsAdmin && (
            <div className="flex items-center rounded-[6px] border border-border-primary bg-surface-primary p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setViewMode("by_member")}
                className={`px-2.5 py-1 rounded-[4px] font-mono transition-colors ${
                  viewMode === "by_member"
                    ? "bg-surface-secondary text-text-primary font-medium"
                    : "text-text-muted hover:text-text-primary"
                }`}
              >
                By Member
              </button>
              <button
                type="button"
                onClick={() => setViewMode("all")}
                className={`px-2.5 py-1 rounded-[4px] font-mono transition-colors ${
                  viewMode === "all"
                    ? "bg-surface-secondary text-text-primary font-medium"
                    : "text-text-muted hover:text-text-primary"
                }`}
              >
                All Tasks
              </button>
            </div>
          )}

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-8 rounded-[6px] bg-surface-primary border border-border-primary px-2.5 text-xs font-mono text-text-primary"
          >
            <option value="all">All statuses</option>
            {TASK_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>

          {isWsAdmin && (
            <Button size="sm" onClick={() => setShowCreate((v) => !v)} className="gap-1.5">
              <Plus className="w-3.5 h-3.5" />
              <span>{showCreate ? "Cancel" : "Assign Task"}</span>
            </Button>
          )}
        </div>
      </div>

      {error && (
        <div className="p-2.5 rounded-[6px] bg-semantic-danger/10 border border-semantic-danger/30 text-xs text-semantic-danger">
          {error}
        </div>
      )}

      {/* Owner / Admin Task Creation Form */}
      {isWsAdmin && showCreate && (
        <form
          onSubmit={handleCreate}
          className="p-5 rounded-[12px] border border-border-primary bg-surface-primary shadow-specular-top space-y-4"
        >
          <div className="text-sm font-medium text-text-primary">
            Create &amp; Assign Task (Project and/or Hackathon required)
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-text-secondary block mb-1.5">Project (optional if Hackathon selected)</label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full h-8 rounded-[6px] bg-surface-primary border border-border-primary px-2.5 text-xs text-text-primary"
              >
                <option value="">— None —</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-text-secondary block mb-1.5">Hackathon / Competition (optional if Project selected)</label>
              <select
                value={competitionId}
                onChange={(e) => setCompetitionId(e.target.value)}
                className="w-full h-8 rounded-[6px] bg-surface-primary border border-border-primary px-2.5 text-xs text-text-primary"
              >
                <option value="">— None —</option>
                {competitions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="text-xs text-text-secondary block mb-1.5">Task Title</label>
              <Input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Implement submission freeze API & UI"
              />
            </div>
            <div>
              <label className="text-xs text-text-secondary block mb-1.5">Assign To</label>
              <select
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
                className="w-full h-8 rounded-[6px] bg-surface-primary border border-border-primary px-2.5 text-xs text-text-primary"
              >
                {eligibleAssignees.map((m) => (
                  <option key={m.user_id} value={m.user_id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="text-xs text-text-secondary block mb-1.5">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full h-8 rounded-[6px] bg-surface-primary border border-border-primary px-2.5 text-xs text-text-primary"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-text-secondary block mb-1.5">Due Date (optional)</label>
              <DateTimePicker value={dueDate} onChange={setDueDate} placeholder="Pick due date" />
            </div>
            <div>
              <label className="text-xs text-text-secondary block mb-1.5">Notes (optional)</label>
              <Input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Acceptance criteria or details..."
              />
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" size="sm" disabled={creating || (!projectId && !competitionId)}>
              {creating ? "Assigning..." : "Create & Assign Task"}
            </Button>
          </div>
        </form>
      )}

      {/* Task Views */}
      {loading ? (
        <div className="py-10 flex justify-center">
          <WaveformLoader label="Loading tasks..." />
        </div>
      ) : tasks.length === 0 ? (
        <div className="p-10 rounded-[12px] border border-dashed border-border-primary text-center text-xs text-text-muted">
          No tasks found for the selected filter.
        </div>
      ) : isWsAdmin && viewMode === "by_member" ? (
        /* Owner Expandable Member -> Project/Hackathon -> Task View */
        <div className="space-y-3">
          {memberHierarchy.map((mg) => {
            const mOpen = !!expandedMembers[mg.memberId];
            return (
              <div
                key={mg.memberId}
                className="rounded-[10px] border border-border-primary bg-surface-primary overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() =>
                    setExpandedMembers((prev) => ({ ...prev, [mg.memberId]: !prev[mg.memberId] }))
                  }
                  className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-surface-hover transition-colors text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {mOpen ? (
                      <ChevronDown className="w-4 h-4 text-text-muted flex-shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-text-muted flex-shrink-0" />
                    )}
                    <UserIcon className="w-4 h-4 text-text-secondary flex-shrink-0" />
                    <span className="text-xs font-medium text-text-primary truncate">
                      {mg.memberName}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] font-mono text-text-muted flex-shrink-0">
                    <span>{mg.totalTasks} tasks</span>
                    <span>·</span>
                    <span className="text-semantic-success">{mg.doneCount} done</span>
                    <span className="text-semantic-warning">{mg.inProgressCount} active</span>
                    <span>{mg.notStartedCount} not started</span>
                  </div>
                </button>

                {mOpen && (
                  <div className="border-t border-border-subtle bg-surface-secondary/20 px-4 py-3 space-y-2.5">
                    {mg.containers.map((ct) => {
                      const cStateKey = `${mg.memberId}:${ct.key}`;
                      const cOpen = !!expandedContainers[cStateKey];
                      return (
                        <div
                          key={cStateKey}
                          className="rounded-[8px] border border-border-subtle bg-surface-primary overflow-hidden"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedContainers((prev) => ({
                                ...prev,
                                [cStateKey]: !prev[cStateKey],
                              }))
                            }
                            className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-surface-hover transition-colors text-left"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              {cOpen ? (
                                <ChevronDown className="w-3.5 h-3.5 text-text-muted flex-shrink-0" />
                              ) : (
                                <ChevronRight className="w-3.5 h-3.5 text-text-muted flex-shrink-0" />
                              )}
                              {ct.kind === "project" ? (
                                <FolderKanban className="w-3.5 h-3.5 text-text-secondary flex-shrink-0" />
                              ) : (
                                <Trophy className="w-3.5 h-3.5 text-text-secondary flex-shrink-0" />
                              )}
                              <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded border border-border-subtle bg-surface-secondary text-text-muted">
                                {ct.kind === "project" ? "Project" : "Hackathon"}
                              </span>
                              <span className="text-xs font-medium text-text-primary truncate">
                                {ct.name}
                              </span>
                            </div>
                            <span className="text-[11px] font-mono text-text-muted flex-shrink-0">
                              {ct.tasks.length} task{ct.tasks.length === 1 ? "" : "s"}
                            </span>
                          </button>

                          {cOpen && (
                            <div className="border-t border-border-subtle divide-y divide-border-subtle">
                              {ct.tasks.map((t) => (
                                <div
                                  key={`${cStateKey}:${t.id}`}
                                  className="px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-surface-secondary/10"
                                >
                                  <div className="min-w-0 space-y-0.5">
                                    <div className="flex items-center gap-2">
                                      {t.status === "done" ? (
                                        <CheckCircle2 className="w-3.5 h-3.5 text-semantic-success flex-shrink-0" />
                                      ) : (
                                        <Circle className="w-3.5 h-3.5 text-text-muted flex-shrink-0" />
                                      )}
                                      <span
                                        className={`text-xs font-medium ${
                                          t.status === "done"
                                            ? "line-through text-text-muted"
                                            : "text-text-primary"
                                        }`}
                                      >
                                        {t.title}
                                      </span>
                                    </div>
                                    {t.description && (
                                      <p className="text-[11px] text-text-muted pl-5">
                                        {t.description}
                                      </p>
                                    )}
                                    <div className="text-[10px] font-mono text-text-muted pl-5 flex flex-wrap items-center gap-2">
                                      <span className="uppercase">{t.priority}</span>
                                      {t.due_date && (
                                        <span>· Due {new Date(t.due_date).toLocaleDateString()}</span>
                                      )}
                                      {t.project_name && ct.kind === "competition" && (
                                        <span>· Also in Project: {t.project_name}</span>
                                      )}
                                      {t.competition_name && ct.kind === "project" && (
                                        <span>· Also in Hackathon: {t.competition_name}</span>
                                      )}
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2 flex-shrink-0 pl-5 sm:pl-0">
                                    <select
                                      value={t.status === "todo" ? "not_started" : t.status}
                                      onChange={(e) => updateTaskStatus(t.id, e.target.value)}
                                      className={`h-7 rounded-full px-2.5 text-[10px] font-mono focus:outline-none ${statusPillClass(
                                        t.status
                                      )}`}
                                    >
                                      {TASK_STATUSES.map((s) => (
                                        <option
                                          key={s.value}
                                          value={s.value}
                                          className="bg-surface-elevated text-text-primary"
                                        >
                                          {s.label}
                                        </option>
                                      ))}
                                    </select>
                                    <button
                                      type="button"
                                      onClick={() => deleteTask(t.id)}
                                      className="p-1 text-text-muted hover:text-semantic-danger transition-colors"
                                      title="Delete task"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        /* Flat List View (for Members or Owner "All Tasks") */
        <div className="border border-border-primary rounded-[12px] bg-surface-primary divide-y divide-border-subtle">
          {tasks.map((task) => (
            <div
              key={task.id}
              className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-surface-hover transition-colors"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2.5">
                  {task.status === "done" ? (
                    <CheckCircle2 className="w-4 h-4 text-semantic-success flex-shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-text-muted flex-shrink-0" />
                  )}
                  <span
                    className={`text-xs font-medium ${
                      task.status === "done" ? "line-through text-text-muted" : "text-text-primary"
                    }`}
                  >
                    {task.title}
                  </span>
                </div>
                {task.description && (
                  <p className="text-[11px] text-text-muted pl-6">{task.description}</p>
                )}
                <div className="flex flex-wrap items-center gap-2 pl-6 text-[10px] font-mono text-text-muted">
                  <span className="uppercase">{task.priority}</span>
                  {task.project_name && (
                    <Link
                      href={`/dashboard/projects/${task.project_id}`}
                      className="px-1.5 py-0.5 rounded border border-border-subtle bg-surface-secondary hover:text-text-primary"
                    >
                      Project: {task.project_name}
                    </Link>
                  )}
                  {task.competition_name && (
                    <Link
                      href={`/dashboard/competitions/${task.competition_id}`}
                      className="px-1.5 py-0.5 rounded border border-border-subtle bg-surface-secondary hover:text-text-primary"
                    >
                      Hackathon: {task.competition_name}
                    </Link>
                  )}
                  {task.assignee_name && <span>· Assignee: {task.assignee_name}</span>}
                  {task.due_date && <span>· Due {new Date(task.due_date).toLocaleDateString()}</span>}
                </div>
              </div>

              <div className="flex items-center gap-2 flex-shrink-0 pl-6 sm:pl-0">
                <select
                  value={task.status === "todo" ? "not_started" : task.status}
                  onChange={(e) => updateTaskStatus(task.id, e.target.value)}
                  className={`h-7 rounded-full px-2.5 text-[10px] font-mono focus:outline-none ${statusPillClass(
                    task.status
                  )}`}
                >
                  {TASK_STATUSES.map((s) => (
                    <option
                      key={s.value}
                      value={s.value}
                      className="bg-surface-elevated text-text-primary"
                    >
                      {s.label}
                    </option>
                  ))}
                </select>
                {isWsAdmin && (
                  <button
                    type="button"
                    onClick={() => deleteTask(task.id)}
                    className="p-1 text-text-muted hover:text-semantic-danger transition-colors"
                    title="Delete task"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
