"use client";

import React, { useEffect, useState, useCallback } from "react";
import { CheckCircle2, Circle, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { ApiClient } from "@/lib/api";

interface TaskItem {
  id: string;
  project_id?: string;
  title: string;
  status: string;
  priority: string;
}

export default function TasksPage() {
  const { activeWorkspace } = useWorkspace();
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [filter, setFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState("medium");
  const [creating, setCreating] = useState(false);

  const fetchTasks = useCallback(async () => {
    if (!activeWorkspace) return;
    setLoading(true);
    try {
      const qs = filter === "all" ? "" : `&status=${filter}`;
      const res = await ApiClient.request<TaskItem[]>(
        `/tasks?workspace_id=${activeWorkspace.id}${qs}`
      );
      if (res.success && res.data) {
        setTasks(res.data);
      }
    } finally {
      setLoading(false);
    }
  }, [activeWorkspace, filter]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspace || !title.trim()) return;
    setCreating(true);
    try {
      const res = await ApiClient.request<TaskItem>("/tasks", {
        method: "POST",
        body: JSON.stringify({
          workspace_id: activeWorkspace.id,
          title: title.trim(),
          priority,
        }),
      });
      if (res.success && res.data) {
        setTitle("");
        await fetchTasks();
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
    await fetchTasks();
  };

  const deleteTask = async (id: string) => {
    await ApiClient.request(`/tasks/${id}`, { method: "DELETE" });
    await fetchTasks();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-border-subtle">
        <div>
          <h1 className="text-xl font-medium tracking-tight text-text-primary">Tasks & Issues</h1>
          <p className="text-xs text-text-muted mt-1 font-mono">
            {activeWorkspace?.name} · {tasks.length} tasks
          </p>
        </div>

        <div className="flex items-center gap-1.5 text-xs">
          {["all", "todo", "in_progress", "done"].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilter(st)}
              className={`px-2.5 py-1 rounded-[6px] font-mono capitalize transition-colors ${
                filter === st
                  ? "bg-surface-elevated text-text-primary border border-border-primary"
                  : "text-text-muted hover:text-text-primary"
              }`}
            >
              {st.replace("_", " ")}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleCreate} className="flex gap-2">
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Quick capture a task..."
          className="flex-1"
        />
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          className="h-8 rounded-[6px] bg-surface-primary border border-border-primary px-2.5 text-xs text-text-primary"
        >
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>
        <Button type="submit" disabled={creating} className="gap-1.5">
          <Plus className="w-3.5 h-3.5" />
          <span>Add Task</span>
        </Button>
      </form>

      <div className="border border-border-primary rounded-[12px] bg-surface-primary overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs font-mono text-text-muted">Loading tasks...</div>
        ) : tasks.length === 0 ? (
          <div className="p-8 text-center text-xs text-text-muted">
            No tasks match this filter.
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
                <span className="font-mono text-[10px] uppercase text-text-muted">{t.priority}</span>
                <button
                  type="button"
                  onClick={() => deleteTask(t.id)}
                  className="p-1 text-text-muted hover:text-semantic-danger transition-colors"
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
