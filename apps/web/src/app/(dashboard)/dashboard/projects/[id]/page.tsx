"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Circle, Plus, Trash2 } from "lucide-react";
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
}

export default function ProjectDetailPage() {
  const params = useParams<{ id: string }>();
  const projectId = params.id;
  const { activeWorkspace } = useWorkspace();

  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [progress, setProgress] = useState<ProgressData | null>(null);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskPriority, setNewTaskPriority] = useState("medium");
  const [creating, setCreating] = useState(false);

  const loadAll = useCallback(async () => {
    if (!activeWorkspace || !projectId) return;
    setLoading(true);
    try {
      const [projRes, progRes, tasksRes] = await Promise.all([
        ApiClient.request<ProjectDetail>(`/projects/${projectId}?workspace_id=${activeWorkspace.id}`),
        ApiClient.request<ProgressData>(`/projects/${projectId}/progress?workspace_id=${activeWorkspace.id}`),
        ApiClient.request<TaskItem[]>(`/tasks?workspace_id=${activeWorkspace.id}&project_id=${projectId}`),
      ]);
      if (projRes.success && projRes.data) setProject(projRes.data);
      if (progRes.success && progRes.data) setProgress(progRes.data);
      if (tasksRes.success && tasksRes.data) setTasks(tasksRes.data);
    } finally {
      setLoading(false);
    }
  }, [activeWorkspace, projectId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspace || !newTaskTitle.trim()) return;
    setCreating(true);
    try {
      const res = await ApiClient.request<TaskItem>("/tasks", {
        method: "POST",
        body: JSON.stringify({
          workspace_id: activeWorkspace.id,
          project_id: projectId,
          title: newTaskTitle.trim(),
          priority: newTaskPriority,
        }),
      });
      if (res.success && res.data) {
        setNewTaskTitle("");
        await loadAll();
      }
    } finally {
      setCreating(false);
    }
  };

  const toggleTask = async (task: TaskItem) => {
    const nextStatus = task.status === "done" ? "todo" : "done";
    await ApiClient.request(`/tasks/${task.id}`, {
      method: "PATCH",
      body: JSON.stringify({ status: nextStatus }),
    });
    await loadAll();
  };

  const deleteTask = async (taskId: string) => {
    await ApiClient.request(`/tasks/${taskId}`, { method: "DELETE" });
    await loadAll();
  };

  if (loading) {
    return <div className="text-xs font-mono text-text-muted py-8">Loading project...</div>;
  }

  if (!project) {
    return (
      <div className="text-xs text-text-secondary py-8">
        Project not found.{" "}
        <Link href="/dashboard/projects" className="underline text-text-primary">
          Back to projects
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard/projects"
        className="inline-flex items-center gap-1.5 text-xs text-text-muted hover:text-text-primary transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Projects</span>
      </Link>

      {/* Header & Progress */}
      <div className="p-6 rounded-[12px] border border-border-primary bg-surface-primary shadow-specular-top space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-medium tracking-tight text-text-primary">{project.name}</h1>
            {project.short_description && (
              <p className="text-xs text-text-secondary mt-1">{project.short_description}</p>
            )}
          </div>
          <div className="flex items-center gap-3 font-mono text-[11px] text-text-muted">
            <span className="px-2 py-0.5 rounded border border-border-subtle bg-surface-secondary capitalize">
              {project.status}
            </span>
            <span className="px-2 py-0.5 rounded border border-border-subtle bg-surface-secondary capitalize">
              {project.priority}
            </span>
          </div>
        </div>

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

      {/* Add Task Inline Form */}
      <form onSubmit={handleAddTask} className="flex gap-2">
        <Input
          value={newTaskTitle}
          onChange={(e) => setNewTaskTitle(e.target.value)}
          placeholder="Add a task to this project..."
          className="flex-1"
        />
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

      {/* Tasks List */}
      <div className="border border-border-primary rounded-[12px] bg-surface-primary overflow-hidden">
        {tasks.length === 0 ? (
          <div className="p-8 text-center text-xs text-text-muted">
            No tasks in this project yet. Add one above.
          </div>
        ) : (
          tasks.map((t) => (
            <div
              key={t.id}
              className="px-4 py-2.5 border-b border-border-subtle last:border-b-0 flex items-center justify-between hover:bg-surface-hover transition-colors text-xs"
            >
              <button
                type="button"
                onClick={() => toggleTask(t)}
                className="flex items-center gap-3 min-w-0 text-left flex-1"
              >
                {t.status === "done" ? (
                  <CheckCircle2 className="w-4 h-4 text-semantic-success flex-shrink-0" />
                ) : (
                  <Circle className="w-4 h-4 text-text-muted hover:text-text-primary flex-shrink-0" />
                )}
                <span className={`truncate ${t.status === "done" ? "line-through text-text-muted" : "text-text-primary"}`}>
                  {t.title}
                </span>
              </button>

              <div className="flex items-center gap-3 flex-shrink-0">
                <span className="font-mono text-[10px] uppercase text-text-muted">
                  {t.priority}
                </span>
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
          ))
        )}
      </div>
    </div>
  );
}
