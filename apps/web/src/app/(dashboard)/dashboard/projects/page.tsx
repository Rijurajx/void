"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { FolderKanban, Plus, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { ApiClient } from "@/lib/api";

interface ProjectItem {
  id: string;
  name: string;
  slug: string;
  short_description?: string;
  status: string;
  priority: string;
  progress_strategy: string;
  created_at: string;
}

function toSlug(v: string) {
  return v
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default function ProjectsPage() {
  const { activeWorkspace } = useWorkspace();
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("medium");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchProjects = useCallback(async () => {
    if (!activeWorkspace) return;
    setLoading(true);
    try {
      const res = await ApiClient.request<ProjectItem[]>(
        `/projects?workspace_id=${activeWorkspace.id}`
      );
      if (res.success && res.data) {
        setProjects(res.data);
      }
    } finally {
      setLoading(false);
    }
  }, [activeWorkspace]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspace) return;
    setSubmitting(true);
    setError(null);

    try {
      const res = await ApiClient.request<ProjectItem>(
        `/projects?workspace_id=${activeWorkspace.id}`,
        {
          method: "POST",
          body: JSON.stringify({
            name,
            slug: slug || toSlug(name),
            short_description: description || undefined,
            priority,
          }),
        }
      );

      if (res.success && res.data) {
        setProjects((prev) => [res.data!, ...prev]);
        setName("");
        setSlug("");
        setDescription("");
        setShowCreate(false);
      } else {
        setError(res.error?.message || "Failed to create project");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-5 border-b border-border-subtle">
        <div>
          <h1 className="text-xl font-medium tracking-tight text-text-primary">Projects</h1>
          <p className="text-xs text-text-muted mt-1 font-mono">
            {activeWorkspace?.name} · {projects.length} total
          </p>
        </div>
        <Button size="sm" onClick={() => setShowCreate((v) => !v)} className="gap-1.5">
          <Plus className="w-3.5 h-3.5" />
          <span>{showCreate ? "Cancel" : "New Project"}</span>
        </Button>
      </div>

      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="p-5 rounded-[12px] border border-border-primary bg-surface-primary shadow-specular-top space-y-4"
        >
          <div className="text-sm font-medium text-text-primary">Create New Project</div>
          {error && (
            <div className="p-2.5 rounded-[6px] bg-semantic-danger/10 border border-semantic-danger/30 text-xs text-semantic-danger">
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-text-secondary block mb-1.5">Project Name</label>
              <Input
                required
                minLength={2}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setSlug(toSlug(e.target.value));
                }}
                placeholder="e.g. AntarikXplorer"
              />
            </div>
            <div>
              <label className="text-xs text-text-secondary block mb-1.5">Slug</label>
              <Input
                required
                minLength={2}
                className="font-mono"
                value={slug}
                onChange={(e) => setSlug(toSlug(e.target.value))}
                placeholder="antarikxplorer"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="text-xs text-text-secondary block mb-1.5">Short Description</label>
              <Input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Satellite imagery pipeline for NASA Space Apps"
              />
            </div>
            <div>
              <label className="text-xs text-text-secondary block mb-1.5">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full h-8 rounded-[6px] bg-surface-primary border border-border-primary px-2.5 text-[13px] text-text-primary"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" size="sm" disabled={submitting}>
              {submitting ? "Creating..." : "Create Project"}
            </Button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="text-xs font-mono text-text-muted py-8">Loading projects...</div>
      ) : projects.length === 0 ? (
        <div className="p-12 rounded-[12px] border border-dashed border-border-primary text-center">
          <FolderKanban className="w-6 h-6 text-text-muted mx-auto mb-3" />
          <p className="text-sm text-text-primary font-medium mb-1">No projects yet</p>
          <p className="text-xs text-text-muted mb-4">
            Create your first project to organize tasks, milestones, and specifications.
          </p>
          <Button size="sm" variant="secondary" onClick={() => setShowCreate(true)}>
            Create project
          </Button>
        </div>
      ) : (
        <div className="border border-border-primary rounded-[12px] bg-surface-primary overflow-hidden">
          <div className="grid grid-cols-12 px-4 py-2.5 border-b border-border-subtle text-[11px] font-medium text-text-muted uppercase tracking-wider">
            <div className="col-span-6">Project</div>
            <div className="col-span-2">Status</div>
            <div className="col-span-2">Priority</div>
            <div className="col-span-2 text-right">Open</div>
          </div>
          {projects.map((project) => (
            <Link
              key={project.id}
              href={`/dashboard/projects/${project.id}`}
              className="grid grid-cols-12 px-4 py-3 border-b border-border-subtle last:border-b-0 hover:bg-surface-hover transition-colors items-center text-xs"
            >
              <div className="col-span-6 pr-4 min-w-0">
                <div className="font-medium text-text-primary truncate">{project.name}</div>
                {project.short_description && (
                  <div className="text-[11px] text-text-muted truncate mt-0.5">
                    {project.short_description}
                  </div>
                )}
              </div>
              <div className="col-span-2 font-mono text-[11px] capitalize text-text-secondary">
                {project.status}
              </div>
              <div className="col-span-2 font-mono text-[11px] capitalize text-text-secondary">
                {project.priority}
              </div>
              <div className="col-span-2 flex justify-end text-text-muted">
                <ArrowUpRight className="w-4 h-4" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
