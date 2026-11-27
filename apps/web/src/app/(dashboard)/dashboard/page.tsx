"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  FolderKanban,
  CheckCircle2,
  Plus,
  ArrowRight,
  Circle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { ApiClient } from "@/lib/api";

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
  project_id?: string;
  title: string;
  status: string;
  priority: string;
}

export default function DashboardPage() {
  const { activeWorkspace, loading: wsLoading } = useWorkspace();
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  const loadData = useCallback(async () => {
    if (!activeWorkspace) return;
    setLoadingData(true);
    try {
      const [projRes, taskRes] = await Promise.all([
        ApiClient.request<ProjectItem[]>(`/projects?workspace_id=${activeWorkspace.id}`),
        ApiClient.request<TaskItem[]>(`/tasks?workspace_id=${activeWorkspace.id}`),
      ]);
      if (projRes.success && projRes.data) setProjects(projRes.data);
      if (taskRes.success && taskRes.data) setTasks(taskRes.data);
    } finally {
      setLoadingData(false);
    }
  }, [activeWorkspace]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const toggleTask = async (task: TaskItem) => {
    const nextStatus = task.status === "done" ? "todo" : "done";
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t)));
    await ApiClient.request(`/tasks/${task.id}`, {
      method: "PATCH",
      body: JSON.stringify({ status: nextStatus }),
    });
  };

  if (wsLoading || !activeWorkspace) {
    return (
      <div className="text-xs font-mono text-text-muted py-12">
        Loading workspace command center...
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Top Welcome & Quick Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-border-subtle">
        <div>
          <h1 className="text-2xl font-medium tracking-tight text-text-primary">
            Today&apos;s Command Center
          </h1>
          <p className="text-xs text-text-muted mt-1 font-mono">
            Active Workspace: {activeWorkspace.name} · {projects.length} projects · {tasks.length} tasks
          </p>
        </div>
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
      </div>

      {/* Grid: Active Projects & Recent Tasks */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Active Projects */}
        <div className="p-5 rounded-[12px] border border-border-primary bg-surface-primary shadow-specular-top">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <FolderKanban className="w-4 h-4 text-text-secondary" />
              <h2 className="text-sm font-medium text-text-primary">Projects</h2>
            </div>
            <Link href="/dashboard/projects" className="text-xs font-mono text-text-muted hover:text-text-primary flex items-center gap-1">
              <span>View all</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {loadingData ? (
            <div className="text-xs text-text-muted font-mono py-4">Loading projects...</div>
          ) : projects.length === 0 ? (
            <div className="py-6 text-center border border-dashed border-border-subtle rounded-[8px]">
              <p className="text-xs text-text-muted mb-3">No projects in {activeWorkspace.name} yet.</p>
              <Link href="/dashboard/projects">
                <Button size="sm" variant="secondary">Create first project</Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              {projects.slice(0, 5).map((p) => (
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
              ))}
            </div>
          )}
        </div>

        {/* Tasks Overview */}
        <div className="p-5 rounded-[12px] border border-border-primary bg-surface-primary shadow-specular-top">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-text-secondary" />
              <h2 className="text-sm font-medium text-text-primary">Recent Tasks</h2>
            </div>
            <Link href="/dashboard/tasks" className="text-xs font-mono text-text-muted hover:text-text-primary flex items-center gap-1">
              <span>View all</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {loadingData ? (
            <div className="text-xs text-text-muted font-mono py-4">Loading tasks...</div>
          ) : tasks.length === 0 ? (
            <div className="py-6 text-center border border-dashed border-border-subtle rounded-[8px]">
              <p className="text-xs text-text-muted mb-3">No tasks created yet.</p>
              <Link href="/dashboard/tasks">
                <Button size="sm" variant="secondary">Add a task</Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-1.5">
              {tasks.slice(0, 6).map((t) => (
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
                    <span className={`text-xs truncate ${t.status === "done" ? "line-through text-text-muted" : "text-text-primary"}`}>
                      {t.title}
                    </span>
                  </button>
                  <span className="text-[10px] font-mono uppercase text-text-muted flex-shrink-0">
                    {t.priority}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
