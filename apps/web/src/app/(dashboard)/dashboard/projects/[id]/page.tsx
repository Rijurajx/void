"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  ExternalLink,
  FileText,
  FolderGit2,
  Globe,
  Palette,
  Plus,
  Presentation,
  Save,
  Shield,
  Trash2,
  Users,
  Video,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MarkdownEditor, MarkdownViewer } from "@/components/ui/markdown-editor";
import { StickyNotesBoard } from "@/components/sticky-notes/sticky-notes-board";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { ApiClient } from "@/lib/api";

interface ProjectDetail {
  id: string;
  name: string;
  slug: string;
  short_description?: string;
  purpose?: string;
  github_url?: string;
  deployment_url?: string;
  demo_video_url?: string;
  docs_url?: string;
  pitch_deck_url?: string;
  figma_url?: string;
  tech_stack?: string;
  readme_markdown?: string;
  start_date?: string;
  target_date?: string;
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
  const router = useRouter();
  const projectId = params.id;
  const { activeWorkspace } = useWorkspace();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deletingProject, setDeletingProject] = useState(false);

  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [progress, setProgress] = useState<ProgressData | null>(null);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [projectMembers, setProjectMembers] = useState<ResourceMember[]>([]);
  const [wsMembers, setWsMembers] = useState<WorkspaceMember[]>([]);
  const [loading, setLoading] = useState(true);

  // Editable project fields
  const [editDesc, setEditDesc] = useState("");
  const [editPurpose, setEditPurpose] = useState("");
  const [editReadme, setEditReadme] = useState("");
  const [editGithubUrl, setEditGithubUrl] = useState("");
  const [editDeploymentUrl, setEditDeploymentUrl] = useState("");
  const [editDemoVideoUrl, setEditDemoVideoUrl] = useState("");
  const [editDocsUrl, setEditDocsUrl] = useState("");
  const [editPitchDeckUrl, setEditPitchDeckUrl] = useState("");
  const [editFigmaUrl, setEditFigmaUrl] = useState("");
  const [editTechStack, setEditTechStack] = useState("");
  const [editStartDate, setEditStartDate] = useState("");
  const [editTargetDate, setEditTargetDate] = useState("");
  const [editPriority, setEditPriority] = useState("medium");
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
        const p = projRes.data;
        setProject(p);
        setEditDesc(p.short_description || "");
        setEditPurpose(p.purpose || "");
        setEditReadme(p.readme_markdown || "");
        setEditGithubUrl(p.github_url || "");
        setEditDeploymentUrl(p.deployment_url || "");
        setEditDemoVideoUrl(p.demo_video_url || "");
        setEditDocsUrl(p.docs_url || "");
        setEditPitchDeckUrl(p.pitch_deck_url || "");
        setEditFigmaUrl(p.figma_url || "");
        setEditTechStack(p.tech_stack || "");
        setEditStartDate(p.start_date || "");
        setEditTargetDate(p.target_date || "");
        setEditPriority(p.priority || "medium");
        setEditStatus(p.status);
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
  const canEdit = ["owner", "co_owner", "admin", "maintainer", "editor", "contributor"].includes(role);
  const canEditProjectMeta = ["owner", "co_owner", "admin", "maintainer", "editor"].includes(role);
  const canManageMembers = ["owner", "co_owner", "admin", "maintainer"].includes(role);
  const canDeleteProject = ["owner", "co_owner", "admin"].includes(role);

  const handleDeleteProject = async () => {
    if (!activeWorkspace || !project || !canDeleteProject) return;
    setDeletingProject(true);
    try {
      const res = await ApiClient.request(
        `/projects/${project.id}?workspace_id=${activeWorkspace.id}`,
        { method: "DELETE" }
      );
      if (res.success) {
        router.push("/dashboard/projects");
      }
    } finally {
      setDeletingProject(false);
    }
  };

  const handleSaveProjectMeta = async () => {
    if (!activeWorkspace || !project) return;
    setSavingProject(true);
    try {
      await ApiClient.request(`/projects/${project.id}?workspace_id=${activeWorkspace.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          short_description: editDesc || null,
          purpose: editPurpose || null,
          readme_markdown: editReadme || null,
          github_url: editGithubUrl || null,
          deployment_url: editDeploymentUrl || null,
          demo_video_url: editDemoVideoUrl || null,
          docs_url: editDocsUrl || null,
          pitch_deck_url: editPitchDeckUrl || null,
          figma_url: editFigmaUrl || null,
          tech_stack: editTechStack || null,
          start_date: editStartDate || null,
          target_date: editTargetDate || null,
          priority: editPriority,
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

  const eligibleMembers = wsMembers.filter((m) => !["owner", "co_owner", "admin"].includes(m.role));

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
            {canDeleteProject && (
              confirmDelete ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    disabled={deletingProject}
                    className="h-8 px-2.5 rounded-[6px] border border-border-primary bg-surface-secondary text-text-secondary hover:text-text-primary"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteProject}
                    disabled={deletingProject}
                    className="h-8 px-2.5 rounded-[6px] bg-semantic-danger text-white hover:bg-semantic-danger/90"
                  >
                    {deletingProject ? "Deleting..." : "Confirm"}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  title="Delete project"
                  className="h-8 px-2.5 rounded-[6px] border border-border-primary bg-surface-secondary text-text-muted hover:text-semantic-danger hover:border-semantic-danger/40 inline-flex items-center gap-1.5 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              )
            )}
          </div>
        </div>

        {/* Description & Documentation */}
        {canEditProjectMeta ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-text-muted mb-1.5">
                  Summary &amp; Description (Markdown)
                </label>
                <MarkdownEditor
                  value={editDesc}
                  onChange={setEditDesc}
                  minHeight={104}
                  placeholder="Describe the project scope, architecture, and deliverables..."
                />
              </div>
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-text-muted mb-1.5">
                  Purpose &amp; Problem Statement (Markdown)
                </label>
                <MarkdownEditor
                  value={editPurpose}
                  onChange={setEditPurpose}
                  minHeight={104}
                  placeholder="Why does this project exist? Key problem & target outcome..."
                />
              </div>
            </div>

            {/* Links & Stack */}
            <div className="pt-3 border-t border-border-subtle space-y-3">
              <div className="text-[11px] font-mono uppercase tracking-wider text-text-muted">
                Links, Media &amp; Stack
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] text-text-muted block mb-1">GitHub Repo URL</label>
                  <Input
                    value={editGithubUrl}
                    onChange={(e) => setEditGithubUrl(e.target.value)}
                    placeholder="https://github.com/org/repo"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-text-muted block mb-1">Live Deployment URL</label>
                  <Input
                    value={editDeploymentUrl}
                    onChange={(e) => setEditDeploymentUrl(e.target.value)}
                    placeholder="https://app.example.com"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-text-muted block mb-1">Demo Video URL</label>
                  <Input
                    value={editDemoVideoUrl}
                    onChange={(e) => setEditDemoVideoUrl(e.target.value)}
                    placeholder="https://youtu.be/..."
                  />
                </div>
                <div>
                  <label className="text-[11px] text-text-muted block mb-1">Documentation URL</label>
                  <Input
                    value={editDocsUrl}
                    onChange={(e) => setEditDocsUrl(e.target.value)}
                    placeholder="https://docs.example.com"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-text-muted block mb-1">Pitch Deck / Slides URL</label>
                  <Input
                    value={editPitchDeckUrl}
                    onChange={(e) => setEditPitchDeckUrl(e.target.value)}
                    placeholder="https://slides.example.com"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-text-muted block mb-1">Figma / Design URL</label>
                  <Input
                    value={editFigmaUrl}
                    onChange={(e) => setEditFigmaUrl(e.target.value)}
                    placeholder="https://figma.com/file/..."
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                  <label className="text-[11px] text-text-muted block mb-1">Tech Stack</label>
                  <Input
                    value={editTechStack}
                    onChange={(e) => setEditTechStack(e.target.value)}
                    placeholder="Next.js 15, FastAPI, PostgreSQL, Tailwind CSS"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-text-muted block mb-1">Start Date</label>
                  <Input
                    type="date"
                    value={editStartDate}
                    onChange={(e) => setEditStartDate(e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-[11px] text-text-muted block mb-1">Target Date</label>
                  <Input
                    type="date"
                    value={editTargetDate}
                    onChange={(e) => setEditTargetDate(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Long-form README / Technical Documentation */}
            <div className="pt-3 border-t border-border-subtle">
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-[11px] font-mono uppercase tracking-wider text-text-muted">
                  Technical Documentation &amp; README (Markdown)
                </label>
                <div className="flex items-center gap-2">
                  <select
                    value={editPriority}
                    onChange={(e) => setEditPriority(e.target.value)}
                    className="h-7 rounded-[6px] bg-surface-secondary border border-border-primary px-2 text-[11px] font-mono capitalize text-text-primary"
                  >
                    <option value="low">low priority</option>
                    <option value="medium">medium priority</option>
                    <option value="high">high priority</option>
                    <option value="urgent">urgent priority</option>
                  </select>
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={handleSaveProjectMeta}
                    disabled={savingProject}
                    className="gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{savingProject ? "Saving..." : "Save Documentation"}</span>
                  </Button>
                </div>
              </div>
              <MarkdownEditor
                value={editReadme}
                onChange={setEditReadme}
                minHeight={160}
                placeholder="# Architecture&#10;Document setup steps, API contracts, environment variables, and key design decisions..."
              />
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-[8px] border border-border-subtle bg-surface-secondary/20">
                <div className="text-[10px] font-mono uppercase tracking-wider text-text-muted mb-1.5">
                  Description
                </div>
                <MarkdownViewer content={project.short_description} />
              </div>
              {project.purpose && (
                <div className="p-3.5 rounded-[8px] border border-border-subtle bg-surface-secondary/20">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-text-muted mb-1.5">
                    Purpose
                  </div>
                  <MarkdownViewer content={project.purpose} />
                </div>
              )}
            </div>

            {project.readme_markdown && (
              <div className="p-4 rounded-[8px] border border-border-subtle bg-surface-secondary/20">
                <div className="text-[10px] font-mono uppercase tracking-wider text-text-muted mb-2">
                  Technical Documentation
                </div>
                <MarkdownViewer content={project.readme_markdown} />
              </div>
            )}
          </div>
        )}

        {/* Quick Links Bar (visible to all roles when any link is set) */}
        {(project.github_url ||
          project.deployment_url ||
          project.demo_video_url ||
          project.docs_url ||
          project.pitch_deck_url ||
          project.figma_url ||
          project.tech_stack) && (
          <div className="pt-3 border-t border-border-subtle flex flex-wrap items-center gap-2">
            {project.github_url && (
              <a
                href={project.github_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] border border-border-subtle bg-surface-secondary/50 hover:bg-surface-hover text-xs text-text-primary transition-colors"
              >
                <FolderGit2 className="w-3.5 h-3.5 text-text-muted" />
                <span>GitHub</span>
                <ExternalLink className="w-3 h-3 text-text-muted" />
              </a>
            )}
            {project.deployment_url && (
              <a
                href={project.deployment_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] border border-border-subtle bg-surface-secondary/50 hover:bg-surface-hover text-xs text-text-primary transition-colors"
              >
                <Globe className="w-3.5 h-3.5 text-text-muted" />
                <span>Live Deployment</span>
                <ExternalLink className="w-3 h-3 text-text-muted" />
              </a>
            )}
            {project.demo_video_url && (
              <a
                href={project.demo_video_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] border border-border-subtle bg-surface-secondary/50 hover:bg-surface-hover text-xs text-text-primary transition-colors"
              >
                <Video className="w-3.5 h-3.5 text-text-muted" />
                <span>Demo Video</span>
                <ExternalLink className="w-3 h-3 text-text-muted" />
              </a>
            )}
            {project.docs_url && (
              <a
                href={project.docs_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] border border-border-subtle bg-surface-secondary/50 hover:bg-surface-hover text-xs text-text-primary transition-colors"
              >
                <FileText className="w-3.5 h-3.5 text-text-muted" />
                <span>Docs</span>
                <ExternalLink className="w-3 h-3 text-text-muted" />
              </a>
            )}
            {project.pitch_deck_url && (
              <a
                href={project.pitch_deck_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] border border-border-subtle bg-surface-secondary/50 hover:bg-surface-hover text-xs text-text-primary transition-colors"
              >
                <Presentation className="w-3.5 h-3.5 text-text-muted" />
                <span>Pitch Deck</span>
                <ExternalLink className="w-3 h-3 text-text-muted" />
              </a>
            )}
            {project.figma_url && (
              <a
                href={project.figma_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] border border-border-subtle bg-surface-secondary/50 hover:bg-surface-hover text-xs text-text-primary transition-colors"
              >
                <Palette className="w-3.5 h-3.5 text-text-muted" />
                <span>Figma</span>
                <ExternalLink className="w-3 h-3 text-text-muted" />
              </a>
            )}
            {project.tech_stack && (
              <span className="ml-auto text-[11px] font-mono text-text-muted">
                Stack: <span className="text-text-secondary">{project.tech_stack}</span>
              </span>
            )}
          </div>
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

      {activeWorkspace && (
        <StickyNotesBoard
          workspaceId={activeWorkspace.id}
          resourceType="project"
          resourceId={project.id}
        />
      )}
    </div>
  );
}
