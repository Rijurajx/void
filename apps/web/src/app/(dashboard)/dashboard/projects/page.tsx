"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FolderKanban, Plus, ArrowUpRight, Trash2, Braces } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { WaveformLoader } from "@/components/ui/waveform-loader";
import { MarkdownEditor } from "@/components/ui/markdown-editor";
import { ConfirmDeleteModal } from "@/components/ui/confirm-delete-modal";
import { JsonPopulateModal, ProjectJsonPayload } from "@/components/import/json-populate-modal";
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
  const router = useRouter();
  const { activeWorkspace } = useWorkspace();
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [deploymentUrl, setDeploymentUrl] = useState("");
  const [demoVideoUrl, setDemoVideoUrl] = useState("");
  const [techStack, setTechStack] = useState("");
  const [priority, setPriority] = useState("medium");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProjectItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [jsonOpen, setJsonOpen] = useState(false);
  const [jsonSaving, setJsonSaving] = useState(false);
  const [jsonError, setJsonError] = useState<string | null>(null);

  const canDelete = ["owner", "co_owner", "admin"].includes(activeWorkspace?.my_role || "");

  const fetchProjects = useCallback(async () => {
    if (!activeWorkspace) return;
    const ep = `/projects?workspace_id=${activeWorkspace.id}`;
    const cached = ApiClient.getCached<ProjectItem[]>(ep);
    if (cached) {
      setProjects(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }
    try {
      const res = await ApiClient.request<ProjectItem[]>(ep);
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
            github_url: githubUrl || undefined,
            deployment_url: deploymentUrl || undefined,
            demo_video_url: demoVideoUrl || undefined,
            tech_stack: techStack || undefined,
            priority,
          }),
        }
      );

      if (res.success && res.data) {
        setProjects((prev) => [res.data!, ...prev]);
        setName("");
        setSlug("");
        setDescription("");
        setGithubUrl("");
        setDeploymentUrl("");
        setDemoVideoUrl("");
        setTechStack("");
        setShowCreate(false);
      } else {
        setError(res.error?.message || "Failed to create project");
      }
    } catch (err: any) {
      setError(err?.message || "Failed to communicate with API server");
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
        {["owner", "co_owner", "admin"].includes(activeWorkspace?.my_role || "") && (
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setJsonError(null);
                setJsonOpen(true);
              }}
              className="gap-1.5"
            >
              <Braces className="w-3.5 h-3.5" />
              <span>Import JSON</span>
            </Button>
            <Button size="sm" onClick={() => setShowCreate((v) => !v)} className="gap-1.5">
              <Plus className="w-3.5 h-3.5" />
              <span>{showCreate ? "Cancel" : "New Project"}</span>
            </Button>
          </div>
        )}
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

          <div>
            <label className="text-xs text-text-secondary block mb-1.5">
              Description (Markdown supported)
            </label>
            <MarkdownEditor
              value={description}
              onChange={setDescription}
              minHeight={96}
              placeholder="Summarize goals, architecture, and scope..."
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="text-xs text-text-secondary block mb-1.5">GitHub Repo URL</label>
              <Input
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/org/repo"
              />
            </div>
            <div>
              <label className="text-xs text-text-secondary block mb-1.5">Deployment URL</label>
              <Input
                value={deploymentUrl}
                onChange={(e) => setDeploymentUrl(e.target.value)}
                placeholder="https://app.example.com"
              />
            </div>
            <div>
              <label className="text-xs text-text-secondary block mb-1.5">Demo Video URL</label>
              <Input
                value={demoVideoUrl}
                onChange={(e) => setDemoVideoUrl(e.target.value)}
                placeholder="https://youtu.be/..."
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

          <div>
            <label className="text-xs text-text-secondary block mb-1.5">Tech Stack</label>
            <Input
              value={techStack}
              onChange={(e) => setTechStack(e.target.value)}
              placeholder="Next.js 15, FastAPI, PostgreSQL, Tailwind CSS"
            />
          </div>

          <div className="flex justify-end">
            <Button type="submit" size="sm" disabled={submitting}>
              {submitting ? "Creating..." : "Create Project"}
            </Button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="py-10 flex justify-center">
          <WaveformLoader label="Loading projects..." />
        </div>
      ) : projects.length === 0 ? (
        <div className="p-12 rounded-[12px] border border-dashed border-border-primary text-center">
          <FolderKanban className="w-6 h-6 text-text-muted mx-auto mb-3" />
          <p className="text-sm text-text-primary font-medium mb-1">No projects yet</p>
          {["owner", "co_owner", "admin"].includes(activeWorkspace?.my_role || "") ? (
            <>
              <p className="text-xs text-text-muted mb-4">
                Create your first project to organize tasks, milestones, and specifications.
              </p>
              <Button size="sm" variant="secondary" onClick={() => setShowCreate(true)}>
                Create project
              </Button>
            </>
          ) : (
            <p className="text-xs text-text-muted">
              No projects have been shared with you yet. Ask your workspace owner to grant you access.
            </p>
          )}
        </div>
      ) : (
        <div className="border border-border-primary rounded-[12px] bg-surface-primary overflow-x-auto">
          <div className="min-w-[540px]">
          <div className="grid grid-cols-12 px-4 py-2.5 border-b border-border-subtle text-[11px] font-medium text-text-muted uppercase tracking-wider">
            <div className="col-span-6">Project</div>
            <div className="col-span-2">Status</div>
            <div className="col-span-2">Priority</div>
            <div className="col-span-2 text-right">Open</div>
          </div>
          {projects.map((project) => (
            <div
              key={project.id}
              className="grid grid-cols-12 px-4 py-3 border-b border-border-subtle last:border-b-0 hover:bg-surface-hover transition-colors items-center text-xs"
            >
              <Link
                href={`/dashboard/projects/${project.id}`}
                className="col-span-10 grid grid-cols-10 items-center min-w-0"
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
              </Link>
              <div className="col-span-2 flex items-center justify-end gap-1.5 text-text-muted">
                {canDelete && (
                  <button
                    type="button"
                    title={`Delete ${project.name}`}
                    onClick={() => {
                      setDeleteError(null);
                      setDeleteTarget(project);
                    }}
                    className="p-1.5 rounded-[6px] text-text-muted hover:text-semantic-danger hover:bg-semantic-danger/10 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
                <Link
                  href={`/dashboard/projects/${project.id}`}
                  aria-label={`Open ${project.name}`}
                  className="p-1.5 rounded-[6px] text-text-muted hover:text-text-primary transition-colors"
                >
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          ))}
          </div>
        </div>
      )}

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        entityType="project"
        targetName={deleteTarget?.name || ""}
        description={
          deleteTarget
            ? `This will permanently delete the project "${deleteTarget.name}" and its tasks, branches, and member grants.`
            : undefined
        }
        loading={deleting}
        error={deleteError}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!activeWorkspace || !deleteTarget) return;
          setDeleting(true);
          setDeleteError(null);
          try {
            const res = await ApiClient.request(
              `/projects/${deleteTarget.id}?workspace_id=${activeWorkspace.id}`,
              { method: "DELETE" }
            );
            if (!res.success) {
              setDeleteError(res.error?.message || "Failed to delete project.");
              return;
            }
            setDeleteTarget(null);
            await fetchProjects();
          } finally {
            setDeleting(false);
          }
        }}
      />

      <JsonPopulateModal<ProjectJsonPayload>
        open={jsonOpen}
        entityType="project"
        mode="create"
        loading={jsonSaving}
        externalError={jsonError}
        onClose={() => setJsonOpen(false)}
        onApply={async (data) => {
          if (!activeWorkspace) return;
          setJsonSaving(true);
          setJsonError(null);
          try {
            const ghLinks = (data.github_links || []).filter((l) => l?.url?.trim());
            const depLinks = (data.deployment_links || []).filter((l) => l?.url?.trim());
            const docLinks = (data.docs_links || []).filter((l) => l?.url?.trim());
            const impLinks = (data.important_links || []).filter((l) => l?.url?.trim());
            const techCats = (data.tech_stack_categories || []).filter((c) => c?.name?.trim());
            const flattenedStack = techCats.flatMap((c) => c.tags || []).join(", ");

            const res = await ApiClient.request<ProjectItem>(
              `/projects?workspace_id=${activeWorkspace.id}`,
              {
                method: "POST",
                body: JSON.stringify({
                  name: data.name.trim(),
                  slug: (data.slug && toSlug(data.slug)) || `${toSlug(data.name)}-${Date.now().toString(36).slice(-4)}`,
                  short_description: data.short_description || null,
                  purpose: data.purpose || null,
                  readme_markdown: data.readme_markdown || null,
                  github_url: ghLinks[0]?.url || null,
                  deployment_url: depLinks[0]?.url || null,
                  docs_url: docLinks[0]?.url || null,
                  demo_video_url: data.demo_video_url || null,
                  pitch_deck_url: data.pitch_deck_url || null,
                  figma_url: data.figma_url || null,
                  tech_stack: flattenedStack || null,
                  priority: data.priority || "medium",
                  start_date: data.start_date || null,
                  target_date: data.target_date || null,
                  custom_field_values: {
                    github_links: ghLinks,
                    deployment_links: depLinks,
                    docs_links: docLinks,
                    important_links: impLinks,
                    tech_stack_categories: techCats,
                  },
                }),
              }
            );
            if (!res.success || !res.data) {
              setJsonError(res.error?.message || "Failed to create project from JSON.");
              return;
            }
            setJsonOpen(false);
            router.push(`/dashboard/projects/${res.data.id}`);
          } finally {
            setJsonSaving(false);
          }
        }}
      />
    </div>
  );
}
