"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, BookOpen, FolderKanban, Plus, Trash2, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { WaveformLoader } from "@/components/ui/waveform-loader";
import { ConfirmDeleteModal } from "@/components/ui/confirm-delete-modal";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { ApiClient } from "@/lib/api";

interface ResearchItem {
  id: string;
  title: string;
  summary?: string | null;
  project_id?: string | null;
  competition_id?: string | null;
  project_name?: string | null;
  competition_name?: string | null;
  pages: Array<{ id: string; title?: string; html: string }>;
  updated_at: string;
}

interface SimpleOption {
  id: string;
  name: string;
}

export default function ResearchesPage() {
  const router = useRouter();
  const { activeWorkspace } = useWorkspace();
  const [researches, setResearches] = useState<ResearchItem[]>([]);
  const [projects, setProjects] = useState<SimpleOption[]>([]);
  const [competitions, setCompetitions] = useState<SimpleOption[]>([]);
  const [loading, setLoading] = useState(true);

  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [projectId, setProjectId] = useState("");
  const [competitionId, setCompetitionId] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<ResearchItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const canManage = ["owner", "co_owner", "admin"].includes(activeWorkspace?.my_role || "");

  const loadData = useCallback(async () => {
    if (!activeWorkspace) return;
    const resEp = `/researches?workspace_id=${activeWorkspace.id}`;
    const projEp = `/projects?workspace_id=${activeWorkspace.id}`;
    const compEp = `/competitions?workspace_id=${activeWorkspace.id}`;
    const cachedRes = ApiClient.getCached<ResearchItem[]>(resEp);
    const cachedProj = ApiClient.getCached<SimpleOption[]>(projEp);
    const cachedComp = ApiClient.getCached<SimpleOption[]>(compEp);
    if (cachedRes) {
      setResearches(cachedRes);
      if (cachedProj) setProjects(cachedProj);
      if (cachedComp) setCompetitions(cachedComp);
      setLoading(false);
    } else {
      setLoading(true);
    }
    try {
      const [resRes, projRes, compRes] = await Promise.all([
        ApiClient.request<ResearchItem[]>(resEp),
        ApiClient.request<SimpleOption[]>(projEp),
        ApiClient.request<SimpleOption[]>(compEp),
      ]);
      if (resRes.success && resRes.data) setResearches(resRes.data);
      if (projRes.success && projRes.data) setProjects(projRes.data);
      if (compRes.success && compRes.data) setCompetitions(compRes.data);
    } finally {
      setLoading(false);
    }
  }, [activeWorkspace]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspace || !title.trim()) return;
    setCreating(true);
    setError(null);
    try {
      const res = await ApiClient.request<ResearchItem>(
        `/researches?workspace_id=${activeWorkspace.id}`,
        {
          method: "POST",
          body: JSON.stringify({
            title: title.trim(),
            summary: summary.trim() || null,
            project_id: projectId || null,
            competition_id: competitionId || null,
          }),
        }
      );
      if (!res.success || !res.data) {
        setError(res.error?.message || "Failed to create research paper.");
        return;
      }
      setShowCreate(false);
      setTitle("");
      setSummary("");
      setProjectId("");
      setCompetitionId("");
      router.push(`/dashboard/researches/${res.data.id}`);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-5 border-b border-border-subtle gap-3">
        <div>
          <h1 className="text-xl font-medium tracking-tight text-text-primary">Researches</h1>
          <p className="text-xs text-text-muted mt-1 font-mono">
            {activeWorkspace?.name} · {researches.length} document{researches.length === 1 ? "" : "s"}
          </p>
        </div>
        {canManage && (
          <Button size="sm" onClick={() => setShowCreate((v) => !v)} className="gap-1.5">
            <Plus className="w-3.5 h-3.5" />
            <span>New Research</span>
          </Button>
        )}
      </div>

      {showCreate && canManage && (
        <form
          onSubmit={handleCreate}
          className="p-5 rounded-[12px] border border-border-primary bg-surface-primary shadow-specular-top space-y-4"
        >
          <div className="text-sm font-medium text-text-primary">Create Research Document</div>
          {error && (
            <div className="p-2.5 rounded-[6px] bg-semantic-danger/10 border border-semantic-danger/30 text-xs text-semantic-danger">
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="text-[11px] text-text-muted block mb-1">Research Title</label>
              <Input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Multi-Agent Consensus & Retrieval Architecture"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-[11px] text-text-muted block mb-1">Abstract / Summary (Optional)</label>
              <Input
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Brief abstract or scope of this research paper..."
              />
            </div>
            <div>
              <label className="text-[11px] text-text-muted block mb-1">Link to Project (Optional)</label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full h-8 rounded-[6px] bg-surface-secondary border border-border-primary px-2.5 text-xs text-text-primary"
              >
                <option value="">None</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] text-text-muted block mb-1">Link to Hackathon (Optional)</label>
              <select
                value={competitionId}
                onChange={(e) => setCompetitionId(e.target.value)}
                className="w-full h-8 rounded-[6px] bg-surface-secondary border border-border-primary px-2.5 text-xs text-text-primary"
              >
                <option value="">None</option>
                {competitions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex items-center justify-end gap-2">
            <Button type="button" size="sm" variant="secondary" onClick={() => setShowCreate(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={creating}>
              {creating ? "Creating..." : "Create & Open Doc"}
            </Button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="py-12 flex justify-center">
          <WaveformLoader label="Loading researches..." />
        </div>
      ) : researches.length === 0 ? (
        <div className="p-12 rounded-[12px] border border-dashed border-border-primary text-center">
          <BookOpen className="w-6 h-6 text-text-muted mx-auto mb-3" />
          <p className="text-sm text-text-primary font-medium mb-1">No research papers yet</p>
          {canManage ? (
            <>
              <p className="text-xs text-text-muted mb-4">
                Write long-form multi-page research documents, link them to projects or hackathons, and share them.
              </p>
              <Button size="sm" variant="secondary" onClick={() => setShowCreate(true)}>
                Create first research
              </Button>
            </>
          ) : (
            <p className="text-xs text-text-muted">
              No research papers have been shared with you yet. Ask your workspace owner or co-owner to grant you access.
            </p>
          )}
        </div>
      ) : (
        <div className="border border-border-primary rounded-[12px] bg-surface-primary overflow-x-auto">
          <div className="min-w-[580px]">
            <div className="grid grid-cols-12 px-4 py-2.5 border-b border-border-subtle text-[11px] font-medium text-text-muted uppercase tracking-wider">
              <div className="col-span-5">Research Paper</div>
              <div className="col-span-4">Linked To</div>
              <div className="col-span-1">Pages</div>
              <div className="col-span-2 text-right">Open</div>
            </div>
            {researches.map((item) => (
              <div
                key={item.id}
                className="grid grid-cols-12 px-4 py-3 border-b border-border-subtle last:border-b-0 hover:bg-surface-hover transition-colors items-center text-xs"
              >
                <Link
                  href={`/dashboard/researches/${item.id}`}
                  className="col-span-10 grid grid-cols-10 items-center min-w-0"
                >
                  <div className="col-span-5 pr-4 min-w-0">
                    <div className="font-medium text-text-primary truncate">{item.title}</div>
                    {item.summary && (
                      <div className="text-[11px] text-text-muted truncate mt-0.5">{item.summary}</div>
                    )}
                  </div>
                  <div className="col-span-4 flex flex-wrap gap-1.5 pr-2">
                    {item.project_name && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-border-subtle bg-surface-secondary text-[10px] font-mono text-text-secondary">
                        <FolderKanban className="w-2.5 h-2.5" />
                        <span className="truncate max-w-[110px]">{item.project_name}</span>
                      </span>
                    )}
                    {item.competition_name && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-border-subtle bg-surface-secondary text-[10px] font-mono text-text-secondary">
                        <Trophy className="w-2.5 h-2.5" />
                        <span className="truncate max-w-[110px]">{item.competition_name}</span>
                      </span>
                    )}
                    {!item.project_name && !item.competition_name && (
                      <span className="text-[11px] font-mono text-text-muted">Standalone</span>
                    )}
                  </div>
                  <div className="col-span-1 font-mono text-[11px] text-text-secondary">
                    {item.pages?.length || 1}p
                  </div>
                </Link>
                <div className="col-span-2 flex items-center justify-end gap-1.5 text-text-muted">
                  {canManage && (
                    <button
                      type="button"
                      title={`Delete ${item.title}`}
                      onClick={() => {
                        setDeleteError(null);
                        setDeleteTarget(item);
                      }}
                      className="p-1.5 rounded-[6px] text-text-muted hover:text-semantic-danger hover:bg-semantic-danger/10 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <Link
                    href={`/dashboard/researches/${item.id}`}
                    aria-label={`Open ${item.title}`}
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
        entityType="research"
        targetName={deleteTarget?.title || ""}
        description={
          deleteTarget
            ? `This will permanently delete the research paper "${deleteTarget.title}" and all its pages.`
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
              `/researches/${deleteTarget.id}?workspace_id=${activeWorkspace.id}`,
              { method: "DELETE" }
            );
            if (!res.success) {
              setDeleteError(res.error?.message || "Failed to delete research paper.");
              return;
            }
            setDeleteTarget(null);
            await loadData();
          } finally {
            setDeleting(false);
          }
        }}
      />
    </div>
  );
}
