"use client";

import React, { useState } from "react";
import {
  FolderKanban,
  Trophy,
  CheckCircle2,
  Clock,
  GitBranch,
  ShieldAlert,
  ChevronRight,
  Sparkles,
  Command,
} from "lucide-react";

interface TaskItem {
  id: string;
  title: string;
  status: "done" | "in_progress" | "todo";
  priority: "urgent" | "high" | "medium";
  assignee: string;
  due: string;
}

const DEMO_TASKS: TaskItem[] = [
  {
    id: "TSK-101",
    title: "Implement CapBAC permission DAG inheritance & revocation",
    status: "done",
    priority: "urgent",
    assignee: "Alex",
    due: "Nov 28",
  },
  {
    id: "TSK-102",
    title: "SSRF DNS pre-flight filtering for AI competition ingestion",
    status: "in_progress",
    priority: "high",
    assignee: "You",
    due: "Nov 29",
  },
  {
    id: "TSK-103",
    title: "Draft three-way merge visual diff inspector for spec branches",
    status: "todo",
    priority: "medium",
    assignee: "Elena",
    due: "Dec 01",
  },
  {
    id: "TSK-104",
    title: "Frozen snapshot engine for NASA Space Apps final submission",
    status: "todo",
    priority: "high",
    assignee: "You",
    due: "Dec 03",
  },
];

export function HeroDemo() {
  const [activeTab, setActiveTab] = useState<"tasks" | "overview">("tasks");
  const [selectedTask, setSelectedTask] = useState<TaskItem>(DEMO_TASKS[1]);
  const [tasks, setTasks] = useState<TaskItem[]>(DEMO_TASKS);

  const toggleTaskStatus = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id
          ? { ...t, status: t.status === "done" ? "in_progress" : "done" }
          : t
      )
    );
  };

  return (
    <div className="w-full max-w-5xl mx-auto rounded-[16px] border border-border-primary bg-surface-primary shadow-elevation-modal overflow-hidden">
      {/* Top Window Bar */}
      <div className="h-10 px-4 border-b border-border-subtle bg-surface-primary flex items-center justify-between text-xs text-text-muted">
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-border-primary" />
            <div className="w-2.5 h-2.5 rounded-full bg-border-primary" />
            <div className="w-2.5 h-2.5 rounded-full bg-border-primary" />
          </div>
          <span className="ml-3 font-mono text-[11px] text-text-secondary">
            Engineering / AntarikXplorer
          </span>
        </div>
        <div className="flex items-center gap-2 font-mono text-[11px] bg-surface-secondary px-2 py-0.5 rounded border border-border-subtle">
          <Command className="w-3 h-3 text-text-muted" />
          <span>K</span>
          <span className="text-text-muted">Search or run command</span>
        </div>
      </div>

      {/* Main Workspace Frame */}
      <div className="grid grid-cols-12 min-h-[440px]">
        {/* Left Navigation Sidebar */}
        <div className="col-span-3 border-r border-border-subtle p-3 bg-surface-primary flex flex-col justify-between text-[13px]">
          <div className="space-y-4">
            <div>
              <div className="text-[11px] font-medium text-text-muted uppercase tracking-wider px-2 mb-1.5">
                Workspace
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 px-2 py-1.5 rounded-[6px] bg-surface-secondary text-text-primary font-medium">
                  <FolderKanban className="w-4 h-4 text-text-secondary" />
                  <span>AntarikXplorer</span>
                </div>
                <div className="flex items-center gap-2 px-2 py-1.5 rounded-[6px] text-text-secondary hover:bg-surface-hover transition-colors">
                  <Trophy className="w-4 h-4 text-text-muted" />
                  <span>NASA Space Apps</span>
                </div>
                <div className="flex items-center gap-2 px-2 py-1.5 rounded-[6px] text-text-secondary hover:bg-surface-hover transition-colors">
                  <GitBranch className="w-4 h-4 text-text-muted" />
                  <span>Void OS Core</span>
                </div>
              </div>
            </div>

            <div>
              <div className="text-[11px] font-medium text-text-muted uppercase tracking-wider px-2 mb-1.5">
                Active Branch
              </div>
              <div className="px-2 py-1.5 rounded-[6px] bg-surface-secondary/50 border border-border-subtle flex items-center justify-between font-mono text-xs text-text-secondary">
                <span>main (canonical)</span>
                <span className="w-2 h-2 rounded-full bg-semantic-success" />
              </div>
            </div>
          </div>

          <div className="p-2 rounded-[8px] bg-surface-secondary/60 border border-border-subtle text-xs">
            <div className="flex items-center gap-1.5 text-text-primary font-medium mb-1">
              <Sparkles className="w-3.5 h-3.5 text-semantic-accent" />
              <span>AI Ingestion Agent</span>
            </div>
            <p className="text-[11px] text-text-muted">
              Extracted 3 competition tracks and verified deadline in UTC.
            </p>
          </div>
        </div>

        {/* Center Canvas / Table View */}
        <div className="col-span-6 p-4 bg-surface-secondary/30 flex flex-col">
          {/* View Tabs */}
          <div className="flex items-center justify-between border-b border-border-subtle pb-3 mb-3">
            <div className="flex gap-2 text-xs">
              <button
                onClick={() => setActiveTab("tasks")}
                className={`px-2.5 py-1 rounded-[6px] transition-colors ${
                  activeTab === "tasks"
                    ? "bg-surface-elevated text-text-primary font-medium border border-border-subtle shadow-specular-top"
                    : "text-text-muted hover:text-text-primary"
                }`}
              >
                Tasks & Issues
              </button>
              <button
                onClick={() => setActiveTab("overview")}
                className={`px-2.5 py-1 rounded-[6px] transition-colors ${
                  activeTab === "overview"
                    ? "bg-surface-elevated text-text-primary font-medium border border-border-subtle shadow-specular-top"
                    : "text-text-muted hover:text-text-primary"
                }`}
              >
                Milestones & Specs
              </button>
            </div>
            <div className="text-xs text-text-muted font-mono">
              4 items · 1 blocked
            </div>
          </div>

          {/* Table Rows */}
          <div className="space-y-1 flex-1">
            {tasks.map((task) => (
              <div
                key={task.id}
                onClick={() => setSelectedTask(task)}
                className={`group flex items-center justify-between px-3 py-2 rounded-[6px] border text-xs cursor-pointer transition-all ${
                  selectedTask.id === task.id
                    ? "bg-surface-hover border-border-strong text-text-primary"
                    : "border-transparent hover:bg-surface-secondary hover:border-border-subtle text-text-secondary"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0 pr-2">
                  <button
                    onClick={(e) => toggleTaskStatus(task.id, e)}
                    className="focus:outline-none"
                  >
                    {task.status === "done" ? (
                      <CheckCircle2 className="w-4 h-4 text-semantic-success flex-shrink-0" />
                    ) : (
                      <div className="w-4 h-4 rounded-full border border-border-strong hover:border-text-primary flex-shrink-0 transition-colors" />
                    )}
                  </button>
                  <span className="font-mono text-[11px] text-text-muted flex-shrink-0">
                    {task.id}
                  </span>
                  <span
                    className={`truncate font-normal ${
                      task.status === "done" ? "line-through text-text-muted" : "text-text-primary"
                    }`}
                  >
                    {task.title}
                  </span>
                </div>

                <div className="flex items-center gap-3 flex-shrink-0 tabular-nums font-mono text-[11px] text-text-muted">
                  <span
                    className={`text-[10px] uppercase tracking-wider font-semibold ${
                      task.priority === "urgent"
                        ? "text-semantic-danger"
                        : task.priority === "high"
                        ? "text-semantic-warning"
                        : "text-text-muted"
                    }`}
                  >
                    {task.priority}
                  </span>
                  <span className="text-text-secondary">{task.due}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Contextual Inspector */}
        <div className="col-span-3 border-l border-border-subtle p-4 bg-surface-primary flex flex-col justify-between text-xs">
          <div>
            <div className="flex items-center justify-between text-[11px] text-text-muted font-medium uppercase tracking-wider mb-3">
              <span>Properties Inspector</span>
              <span className="font-mono">{selectedTask.id}</span>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-[11px] text-text-muted block mb-1">Title</label>
                <div className="font-medium text-text-primary text-[13px] leading-snug">
                  {selectedTask.title}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border-subtle text-xs">
                <div>
                  <span className="text-[11px] text-text-muted block mb-0.5">Status</span>
                  <span className="font-mono capitalize text-text-primary">
                    {selectedTask.status.replace("_", " ")}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-text-muted block mb-0.5">Assignee</span>
                  <span className="font-mono text-text-primary">{selectedTask.assignee}</span>
                </div>
              </div>

              <div className="pt-2 border-t border-border-subtle">
                <span className="text-[11px] text-text-muted block mb-1.5">
                  DAG Dependency Link
                </span>
                <div className="p-2 rounded-[6px] bg-surface-secondary border border-border-subtle text-[11px] font-mono text-text-secondary flex items-center justify-between">
                  <span>Prerequisite: TSK-101</span>
                  <ChevronRight className="w-3 h-3 text-text-muted" />
                </div>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-border-subtle text-[11px] text-text-muted font-mono flex items-center justify-between">
            <span>Branch: Isolated</span>
            <span className="text-semantic-success flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-semantic-success" />
              Synced
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
