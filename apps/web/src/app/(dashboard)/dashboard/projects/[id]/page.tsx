"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Circle, Plus, Trash2, Users, Shield, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { ApiClient } from "@/lib/api";

interface ProjectDetail {
  id: string;
  name: string;
  slug: string;
  short_description?: string;
  status: string;
  priority: string;
  progress_strategy: string;
  my_role?: string;
}

interface ProgressData {
  project_id: string;
  strategy: string;
  progress_percent: number;
  total_tasks: number;
  completed_tasks: number;
}

interface TaskItem {
  id: string;
  title: string;
  status: string;
  priority: string;
  assignee_id?: string;
  assignee_name?: string;
}

interface ResourceMember {
  grant_id: string;
  user_id: string;
  display_name: string;
  email?: string;
  is_private_member: boolean;
  role: string;
  is_inherited: boolean;
}

interface WorkspaceMember {
  user_id: string;
  display_name?: string;
  email?: string;
  role: string;
}

export default function ProjectDetailPage() {
  const params = useParams<{ id: string }>();
  const projectId = params.id;
  const { activeWorkspace } = useWorkspace();

  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [progress, setProgress] = useState<ProgressData | null>(null);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [projectMembers, setProjectMembers] = useState<ResourceMember[]>([]);
  const [wsMembers, setWsMembers] = useState<WorkspaceMember[]>([]);
  const [loading, setLoading] = useState(true);

  // Editable project fields
  const [editDesc, setEditDesc] = useState("");
  const [editStatus, setEditStatus] = useState("planned");
  const [savingProject, setSavingProject] = useState(false);

  // Task form
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskPriority, setNewTaskPriority] = useState("medium");
  const [newTaskAssignee, setNewTaskAssignee] = useState("");
  const [creating, setCreating] = useState(false);

  // Access grant form
  const [grantUserId, setGrantUserId] = useState("");
  const [grantRole, setGrantRole] = useState("viewer");
  const [granting, setGranting] = useState(false);

  const loadAll = useCallback(async () => {
    if (!activeWorkspace || !projectId) return;
    setLoading(true);
    try {
      const [projRes, progRes, tasksRes, pmRes, wmRes] = await Promise.all([
        ApiClient.request<ProjectDetail>(`/projects/${projectId}?workspace_id=${activeWorkspace.id}`),
        ApiClient.request<ProgressData>(`/projects/${projectId}/progress?workspace_id=${activeWorkspace.id}`),
        ApiClient.request<TaskItem[]>(`/tasks?workspace_id=${activeWorkspace.id}&project_id=${projectId}`),
        ApiClient.request<ResourceMember[]>(`/projects/${projectId}/members?workspace_id=${activeWorkspace.id}`),
        ApiClient.request<WorkspaceMember[]>(`/workspaces/${activeWorkspace.id}/members`),
      ]);
      if (projRes.success && projRes.data) {
        setProject(projRes.data);
        setEditDesc(projRes.data.short_description || "");
        setEditStatus(projRes.data.status);
      }
      if (progRes.success && progRes.data) setProgress(progRes.data);
      if (tasksRes.success && tasksRes.data) setTasks(tasksRes.data);
      if (pmRes.success && pmRes.data) setProjectMembers(pmRes.data);
      if (wmRes.success && wmRes.data) setWsMembers(wmRes.data);
    } finally {
      setLoading(false);
    }
  }, [activeWorkspace, projectId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const role = project?.my_role || "viewer";
  const canEdit = ["owner", "admin", "maintainer", "editor", "contributor"].includes(role);
  const canEditProjectMeta = ["owner", "admin", "maintainer", "editor"].includes(role);
  const canManageMembers = ["owner", "admin", "maintainer"].includes(role);

  const handleSaveProjectMeta = async () => {
    if (!activeWorkspace || !project) return;
    setSavingProject(true);
    try {
      await ApiClient.request(`/projects/${project.id}?workspace_id=${activeWorkspace.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          short_description: editDesc,
          status: editStatus,
        }),
      });
      await loadAll();
    } finally {
      setSavingProject(false);
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspace || !newTaskTitle.trim() || !canEdit) return;
    setCreating(true);
    try {
      const res = await ApiClient.request<TaskItem>("/tasks", {
        method: "POST",
        body: JSON.stringify({
          workspace_id: activeWorkspace.id,
          project_id: projectId,
          title: newTaskTitle.trim(),
          priority: newTaskPriority,
          assignee_id: newTaskAssignee || undefined,
        }),
      });
      if (res.success && res.data) {
        setNewTaskTitle("");
        setNewTaskAssignee("");
        await loadAll();
      }
    } finally {
      setCreating(false);
    }
  };

  const toggleTask = async (task: TaskItem) => {
    if (!canEdit) return;
    const nextStatus = task.status === "done" ? "todo" : "done";
    await ApiClient.request(`/tasks/${task.id}`, {
      method: "PATCH",
      body: JSON.stringify({ status: nextStatus }),
    });
    await loadAll();
  };

  const deleteTask = async (taskId: string) => {
    if (!canEdit) return;
    await ApiClient.request(`/tasks/${taskId}`, { method: "DELETE" });
    await loadAll();
  };

  const assignTask = async (taskId: string, assigneeId: string) => {
    if (!canEdit) return;
    await ApiClient.request(`/tasks/${taskId}`, {
      method: "PATCH",
      body: JSON.stringify({ assignee_id: assigneeId || null }),
    });
    await loadAll();
  };

  const handleGrantAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspace || !grantUserId) return;
    setGranting(true);
    try {
      await ApiClient.request(`/projects/${projectId}/members?workspace_id=${activeWorkspace.id}`, {
        method: "POST",
        body: JSON.stringify({ user_id: grantUserId, role: grantRole }),
      });
      setGrantUserId("");
      await loadAll();
    } finally {
      setGranting(false);
    }
  };

  const handleRevokeAccess = async (userId: string) => {
    if (!activeWorkspace) return;
    await ApiClient.request(`/projects/${projectId}/members/${userId}?workspace_id=${activeWorkspace.id}`, {
      method: "DELETE",
    });
    await loadAll();
  };

  if (loading) {
    return <div className="text-xs font-mono text-text-muted py-8">Loading project...</div>;
  }

  if (!project) {
    return (
      <div className="text-xs text-text-secondary py-8">
        Project not found or you do not have access.{" "}
        <Link href="/dashboard/projects" className="underline text-text-primary">
          Back to projects
        </Link>
      </div>
    );
  }

  const eligibleMembers = wsMembers.filter((m) => m.role !== "owner" && m.role !== "admin");

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard/projects"
        className="inline-flex items-center gap-1.5 text-xs text-text-muted hover:text-text-primary transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Projects</span>
      </Link>

      {/* Header & Editable Project Metadata */}
      <div className="p-6 rounded-[12px] border border-border-primary bg-surface-primary shadow-specular-top space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-medium tracking-tight text-text-primary">{project.name}</h1>
            <p className="text-[11px] font-mono text-text-muted mt-0.5">
              Your access role: <span className="text-text-primary capitalize">{role}</span>
              {role === "viewer" && " (Read-only)"}
            </p>
          </div>
          <div className="flex items-center gap-2 font-mono text-[11px]">
            {canEditProjectMeta ? (
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value)}
                className="h-8 rounded-[6px] bg-surface-secondary border border-border-primary px-2.5 text-xs capitalize text-text-primary"
              >
                <option value="planned">planned</option>
                <option value="active">active</option>
                <option value="paused">paused</option>
                <option value="completed">completed</option>
              </select>
            ) : (
              <span className="px-2 py-1 rounded border border-border-subtle bg-surface-secondary capitalize text-text-muted">
                {project.status}
              </span>
            )}
          </div>
        </div>

        {/* Description */}
        {canEditProjectMeta ? (
          <div className="flex gap-2">
            <Input
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              placeholder="Project description..."
              className="flex-1"
            />
            <Button size="sm" variant="secondary" onClick={handleSaveProjectMeta} disabled={savingProject} className="gap-1.5">
              <Save className="w-3.5 h-3.5" />
              <span>{savingProject ? "Saving..." : "Save"}</span>
            </Button>
          </div>
        ) : (
          project.short_description && (
            <p className="text-xs text-text-secondary">{project.short_description}</p>
          )
        )}

        {/* Real-time Progress Bar */}
        {progress && (
          <div className="pt-3 border-t border-border-subtle">
            <div className="flex items-center justify-between text-xs font-mono mb-2">
              <span className="text-text-muted">
                Progress ({progress.strategy.replace("_", " ")})
              </span>
              <span className="text-text-primary tabular-nums">
                {progress.progress_percent}% · {progress.completed_tasks}/{progress.total_tasks} tasks
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-surface-secondary overflow-hidden">
              <div
                className="h-full bg-semantic-success transition-all duration-300"
                style={{ width: `${progress.progress_percent}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Add Task Inline Form (hidden for read-only viewers) */}
      {canEdit && (
        <form onSubmit={handleAddTask} className="flex flex-wrap sm:flex-nowrap gap-2">
          <Input
            value={newTaskTitle}
            onChange={(e) => setNewTaskTitle(e.target.value)}
            placeholder="Add a task to this project..."
            className="flex-1 min-w-[200px]"
          />
          <select
            value={newTaskAssignee}
            onChange={(e) => setNewTaskAssignee(e.target.value)}
            className="h-8 rounded-[6px] bg-surface-primary border border-border-primary px-2.5 text-xs text-text-primary"
          >
            <option value="">Unassigned</option>
            {wsMembers.map((m) => (
              <option key={m.user_id} value={m.user_id}>
                {m.display_name || m.email}
              </option>
            ))}
          </select>
          <select
            value={newTaskPriority}
            onChange={(e) => setNewTaskPriority(e.target.value)}
            className="h-8 rounded-[6px] bg-surface-primary border border-border-primary px-2.5 text-xs text-text-primary"
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </select>
          <Button type="submit" size="md" disabled={creating} className="gap-1.5">
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </Button>
        </form>
      )}

      {/* Tasks List */}
      <div className="border border-border-primary rounded-[12px] bg-surface-primary overflow-hidden">
        {tasks.length === 0 ? (
          <div className="p-8 text-center text-xs text-text-muted">
            No tasks in this project yet.
          </div>
        ) : (
          tasks.map((t) => (
            <div
              key={t.id}
              className="px-4 py-2.5 border-b border-border-subtle last:border-b-0 flex items-center justify-between hover:bg-surface-hover transition-colors text-xs"
            >
              <button
                type="button"
                disabled={!canEdit}
                onClick={() => toggleTask(t)}
                className="flex items-center gap-3 min-w-0 text-left flex-1 disabled:cursor-default"
              >
                {t.status === "done" ? (
                  <CheckCircle2 className="w-4 h-4 text-semantic-success flex-shrink-0" />
                ) : (
                  <Circle className="w-4 h-4 text-text-muted flex-shrink-0" />
                )}
                <span className={`truncate ${t.status === "done" ? "line-through text-text-muted" : "text-text-primary"}`}>
                  {t.title}
                </span>
              </button>

              <div className="flex items-center gap-3 flex-shrink-0">
                {canEdit ? (
                  <select
                    value={t.assignee_id || ""}
                    onChange={(e) => assignTask(t.id, e.target.value)}
                    className="h-6 rounded-[4px] bg-surface-secondary border border-border-subtle px-1.5 text-[11px] font-mono text-text-secondary"
                  >
                    <option value="">Unassigned</option>
                    {wsMembers.map((m) => (
                      <option key={m.user_id} value={m.user_id}>
                        {m.display_name || m.email}
                      </option>
                    ))}
                  </select>
                ) : (
                  t.assignee_name && (
                    <span className="font-mono text-[11px] text-text-secondary">
                      @{t.assignee_name}
                    </span>
                  )
                )}
                <span className="font-mono text-[10px] uppercase text-text-muted">
                  {t.priority}
                </span>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => deleteTask(t.id)}
                    className="p-1 text-text-muted hover:text-semantic-danger transition-colors"
                    title="Delete task"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Team & Manual Access Grants */}
      {canManageMembers && (
        <div className="p-5 rounded-[12px] border border-border-primary bg-surface-primary shadow-specular-top space-y-4">
          <div>
            <h2 className="text-sm font-medium text-text-primary flex items-center gap-2">
              <Users className="w-4 h-4 text-text-secondary" />
              <span>Team & Access Control</span>
            </h2>
            <p className="text-[11px] text-text-muted mt-0.5">
              Grant workspace members explicit Viewer or Editor access to this project.
            </p>
          </div>

          <form onSubmit={handleGrantAccess} className="flex flex-col sm:flex-row gap-2">
            <select
              value={grantUserId}
              onChange={(e) => setGrantUserId(e.target.value)}
              className="flex-1 h-8 rounded-[6px] bg-surface-secondary border border-border-primary px-2.5 text-xs text-text-primary"
            >
              <option value="">Select workspace member...</option>
              {eligibleMembers.map((m) => (
                <option key={m.user_id} value={m.user_id}>
                  {m.display_name || m.email || m.user_id}
                </option>
              ))}
            </select>
            <select
              value={grantRole}
              onChange={(e) => setGrantRole(e.target.value)}
              className="h-8 rounded-[6px] bg-surface-secondary border border-border-primary px-2.5 text-xs text-text-primary"
            >
              <option value="viewer">Viewer (Read-only)</option>
              <option value="contributor">Contributor (Tasks + Branches)</option>
              <option value="editor">Editor (Edit & Save)</option>
              <option value="maintainer">Maintainer (Full Control)</option>
            </select>
            <Button type="submit" size="sm" variant="secondary" disabled={!grantUserId || granting}>
              {granting ? "Granting..." : "Grant Access"}
            </Button>
          </form>

          {projectMembers.length > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-border-subtle">
              {projectMembers.map((pm) => (
                <div
                  key={pm.grant_id}
                  className="px-3 py-2 rounded-[6px] border border-border-subtle bg-surface-secondary/30 flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-2">
                    <Shield className="w-3.5 h-3.5 text-text-muted" />
                    <span className="text-text-primary font-medium">{pm.display_name}</span>
                    {pm.is_inherited && (
                      <span className="font-mono text-[10px] text-semantic-accent">
                        (Inherited from Hackathon)
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-[11px] capitalize text-text-secondary">
                      {pm.role}
                    </span>
                    {!pm.is_inherited && (
                      <button
                        type="button"
                        onClick={() => handleRevokeAccess(pm.user_id)}
                        className="text-[11px] text-text-muted hover:text-semantic-danger"
                      >
                        Revoke
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
