"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Trophy, Plus, ArrowUpRight, Clock, Link2, Sparkles, Check, X, Trash2, Braces } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { WaveformLoader } from "@/components/ui/waveform-loader";
import { DateTimePicker } from "@/components/ui/date-time-picker";
import { ConfirmDeleteModal } from "@/components/ui/confirm-delete-modal";
import { CompetitionJsonPayload, JsonPopulateModal } from "@/components/import/json-populate-modal";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { ApiClient } from "@/lib/api";
import { getDeadlineUrgency } from "@/lib/deadlines";

interface CompetitionItem {
  id: string;
  name: string;
  slug: string;
  organizer?: string;
  status: string;
  format: string;
  prize_pool?: string;
  submission_deadline?: string;
}

function toSlug(v: string) {
  return v
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function formatDeadline(iso?: string) {
  if (!iso) return "No deadline";
  const diffMs = new Date(iso).getTime() - Date.now();
  const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  if (days < 0) return "Ended";
  if (days === 0) return "Due today";
  return `${days}d left`;
}

interface ExtractedFact {
  id: string;
  target_field: string;
  extracted_value: unknown;
  confidence_score: number;
  evidence_quote: string;
  status: string;
}

interface StagedProposal {
  id: string;
  source_url?: string | null;
  source_title?: string | null;
  fetch_tier: string;
  facts: ExtractedFact[];
}

export default function CompetitionsPage() {
  const router = useRouter();
  const { activeWorkspace } = useWorkspace();
  const [competitions, setCompetitions] = useState<CompetitionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<CompetitionItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [jsonOpen, setJsonOpen] = useState(false);
  const [jsonSaving, setJsonSaving] = useState(false);
  const [jsonError, setJsonError] = useState<string | null>(null);
  const canDelete = ["owner", "co_owner", "admin"].includes(activeWorkspace?.my_role || "");
  const [showCreate, setShowCreate] = useState(false);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [organizer, setOrganizer] = useState("");
  const [format, setFormat] = useState("online");
  const [prizePool, setPrizePool] = useState("");
  const [deadline, setDeadline] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // AI Ingestion & Staged Proposal state
  const [showIngest, setShowIngest] = useState(false);
  const [ingestMode, setIngestMode] = useState<"url" | "text">("url");
  const [ingestUrl, setIngestUrl] = useState("");
  const [ingestText, setIngestText] = useState("");
  const [ingesting, setIngesting] = useState(false);
  const [proposal, setProposal] = useState<StagedProposal | null>(null);
  const [selectedFacts, setSelectedFacts] = useState<Record<string, boolean>>({});
  const [factOverrides, setFactOverrides] = useState<Record<string, string>>({});
  const [applying, setApplying] = useState(false);

  const fetchCompetitions = useCallback(async () => {
    if (!activeWorkspace) return;
    const ep = `/competitions?workspace_id=${activeWorkspace.id}`;
    const cached = ApiClient.getCached<CompetitionItem[]>(ep);
    if (cached) {
      setCompetitions(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }
    try {
      const res = await ApiClient.request<CompetitionItem[]>(ep);
      if (res.success && res.data) {
        setCompetitions(res.data);
      }
    } finally {
      setLoading(false);
    }
  }, [activeWorkspace]);

  useEffect(() => {
    fetchCompetitions();
  }, [fetchCompetitions]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspace) return;
    setSubmitting(true);
    setError(null);

    try {
      const res = await ApiClient.request<CompetitionItem>(
        `/competitions?workspace_id=${activeWorkspace.id}`,
        {
          method: "POST",
          body: JSON.stringify({
            name,
            slug: slug || toSlug(name),
            organizer: organizer || undefined,
            format,
            prize_pool: prizePool || undefined,
            submission_deadline: deadline || undefined,
          }),
        }
      );

      if (res.success && res.data) {
        setCompetitions((prev) => [res.data!, ...prev]);
        setName("");
        setSlug("");
        setOrganizer("");
        setPrizePool("");
        setDeadline("");
        setShowCreate(false);
      } else {
        setError(res.error?.message || "Failed to create competition");
      }
    } catch (err: any) {
      setError(err?.message || "Failed to communicate with API server");
    } finally {
      setSubmitting(false);
    }
  };

  const handleIngest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspace) return;
    setIngesting(true);
    setError(null);
    try {
      const res = await ApiClient.request<StagedProposal>(
        `/competitions/ingest-url?workspace_id=${activeWorkspace.id}`,
        {
          method: "POST",
          body: JSON.stringify(
            ingestMode === "url"
              ? { url: ingestUrl.trim() }
              : { raw_text: ingestText.trim() }
          ),
        }
      );
      if (!res.success || !res.data) {
        setError(res.error?.message || "Ingestion failed.");
        return;
      }
      setProposal(res.data);
      const sel: Record<string, boolean> = {};
      const ovr: Record<string, string> = {};
      for (const f of res.data.facts) {
        sel[f.id] = true;
        ovr[f.target_field] =
          typeof f.extracted_value === "string"
            ? f.extracted_value
            : JSON.stringify(f.extracted_value);
      }
      setSelectedFacts(sel);
      setFactOverrides(ovr);
    } finally {
      setIngesting(false);
    }
  };

  const handleApplyProposal = async () => {
    if (!activeWorkspace || !proposal) return;
    setApplying(true);
    setError(null);
    try {
      const approvedIds = proposal.facts
        .filter((f) => selectedFacts[f.id])
        .map((f) => f.id);
      const res = await ApiClient.request(
        `/competitions/proposals/${proposal.id}/apply?workspace_id=${activeWorkspace.id}`,
        {
          method: "POST",
          body: JSON.stringify({
            approved_fact_ids: approvedIds,
            overrides: factOverrides,
          }),
        }
      );
      if (!res.success) {
        setError(res.error?.message || "Failed to apply proposal.");
        return;
      }
      setProposal(null);
      setIngestUrl("");
      setIngestText("");
      setShowIngest(false);
      await fetchCompetitions();
    } finally {
      setApplying(false);
    }
  };

  const handleRejectProposal = async () => {
    if (!activeWorkspace || !proposal) return;
    await ApiClient.request(
      `/competitions/proposals/${proposal.id}/reject?workspace_id=${activeWorkspace.id}`,
      { method: "POST" }
    );
    setProposal(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-5 border-b border-border-subtle">
        <div>
          <h1 className="text-xl font-medium tracking-tight text-text-primary">
            Hackathons & Competitions
          </h1>
          <p className="text-xs text-text-muted mt-1 font-mono">
            {activeWorkspace?.name} · {competitions.length} tracked
          </p>
        </div>
        {["owner", "co_owner", "admin"].includes(activeWorkspace?.my_role || "") && (
          <div className="flex flex-wrap items-center gap-2">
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
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setShowIngest((v) => !v);
                setShowCreate(false);
              }}
              className="gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{showIngest ? "Close Import" : "Import URL / Text"}</span>
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setShowCreate((v) => !v);
                setShowIngest(false);
              }}
              className="gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showCreate ? "Cancel" : "Add Competition"}</span>
            </Button>
          </div>
        )}
      </div>

      {showIngest && (
        <div className="p-5 rounded-[12px] border border-border-primary bg-surface-primary shadow-specular-top space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="text-sm font-medium text-text-primary flex items-center gap-2">
                <Link2 className="w-4 h-4 text-text-secondary" />
                <span>AI Competition Ingestion &amp; Staged Proposal</span>
              </div>
              <p className="text-[11px] text-text-muted mt-0.5">
                SSRF-guarded URL fetcher or manual text paste. Review extracted facts before committing.
              </p>
            </div>
            <div className="flex items-center rounded-[6px] border border-border-primary bg-surface-secondary/50 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setIngestMode("url")}
                className={`px-2.5 py-1 rounded-[4px] font-mono ${
                  ingestMode === "url"
                    ? "bg-surface-primary text-text-primary font-medium"
                    : "text-text-muted"
                }`}
              >
                URL Fetch
              </button>
              <button
                type="button"
                onClick={() => setIngestMode("text")}
                className={`px-2.5 py-1 rounded-[4px] font-mono ${
                  ingestMode === "text"
                    ? "bg-surface-primary text-text-primary font-medium"
                    : "text-text-muted"
                }`}
              >
                Paste Text
              </button>
            </div>
          </div>

          {error && (
            <div className="p-2.5 rounded-[6px] bg-semantic-danger/10 border border-semantic-danger/30 text-xs text-semantic-danger">
              {error}
            </div>
          )}

          <form onSubmit={handleIngest} className="space-y-3">
            {ingestMode === "url" ? (
              <div className="flex gap-2">
                <Input
                  required
                  type="url"
                  value={ingestUrl}
                  onChange={(e) => setIngestUrl(e.target.value)}
                  placeholder="https://devpost.com/hackathons/..."
                  className="flex-1"
                />
                <Button type="submit" size="sm" disabled={ingesting}>
                  {ingesting ? "Fetching..." : "Extract Facts"}
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                <textarea
                  required
                  rows={4}
                  value={ingestText}
                  onChange={(e) => setIngestText(e.target.value)}
                  placeholder="Paste hackathon announcement, rules, prize pool, and deadlines..."
                  className="w-full p-3 rounded-[6px] border border-border-primary bg-surface-secondary/30 text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:border-border-strong"
                />
                <div className="flex justify-end">
                  <Button type="submit" size="sm" disabled={ingesting}>
                    {ingesting ? "Extracting..." : "Extract Facts"}
                  </Button>
                </div>
              </div>
            )}
          </form>

          {proposal && (
            <div className="pt-3 border-t border-border-subtle space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-text-secondary">
                  Staged Proposal · {proposal.facts.length} extracted facts ({proposal.fetch_tier})
                </span>
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="secondary" onClick={handleRejectProposal} className="gap-1">
                    <X className="w-3.5 h-3.5" />
                    <span>Reject</span>
                  </Button>
                  <Button size="sm" onClick={handleApplyProposal} disabled={applying} className="gap-1">
                    <Check className="w-3.5 h-3.5" />
                    <span>{applying ? "Committing..." : "Approve & Create Competition"}</span>
                  </Button>
                </div>
              </div>

              <div className="divide-y divide-border-subtle border border-border-subtle rounded-[8px] bg-surface-secondary/20">
                {proposal.facts.map((fact) => (
                  <div key={fact.id} className="p-3 flex flex-col sm:flex-row sm:items-start gap-3">
                    <input
                      type="checkbox"
                      checked={!!selectedFacts[fact.id]}
                      onChange={(e) =>
                        setSelectedFacts((prev) => ({ ...prev, [fact.id]: e.target.checked }))
                      }
                      className="mt-1"
                    />
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono uppercase text-text-primary">
                          {fact.target_field.replace(/_/g, " ")}
                        </span>
                        <span className="text-[10px] font-mono text-text-muted">
                          {Math.round(fact.confidence_score * 100)}% confidence
                        </span>
                      </div>
                      <Input
                        value={factOverrides[fact.target_field] ?? ""}
                        onChange={(e) =>
                          setFactOverrides((prev) => ({
                            ...prev,
                            [fact.target_field]: e.target.value,
                          }))
                        }
                      />
                      <div className="text-[11px] text-text-muted italic truncate">
                        Evidence: &ldquo;{fact.evidence_quote}&rdquo;
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="p-5 rounded-[12px] border border-border-primary bg-surface-primary shadow-specular-top space-y-4"
        >
          <div className="text-sm font-medium text-text-primary">Register Competition</div>
          {error && (
            <div className="p-2.5 rounded-[6px] bg-semantic-danger/10 border border-semantic-danger/30 text-xs text-semantic-danger">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-text-secondary block mb-1.5">Competition Name</label>
              <Input
                required
                minLength={2}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setSlug(toSlug(e.target.value));
                }}
                placeholder="e.g. NASA Space Apps 2026"
              />
            </div>
            <div>
              <label className="text-xs text-text-secondary block mb-1.5">Organizer</label>
              <Input
                value={organizer}
                onChange={(e) => setOrganizer(e.target.value)}
                placeholder="e.g. NASA / Devpost"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="text-xs text-text-secondary block mb-1.5">Format</label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                className="w-full h-8 rounded-[6px] bg-surface-primary border border-border-primary px-2.5 text-xs text-text-primary"
              >
                <option value="online">Online</option>
                <option value="offline">Offline</option>
                <option value="hybrid">Hybrid</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-text-secondary block mb-1.5">Prize Pool</label>
              <Input
                value={prizePool}
                onChange={(e) => setPrizePool(e.target.value)}
                placeholder="e.g. $25,000 + Cloud Credits"
              />
            </div>
            <div>
              <label className="text-xs text-text-secondary block mb-1.5">Submission Deadline</label>
              <DateTimePicker
                value={deadline}
                onChange={setDeadline}
                placeholder="Pick date & time"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" size="sm" disabled={submitting}>
              {submitting ? "Saving..." : "Save Competition"}
            </Button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="py-10 flex justify-center">
          <WaveformLoader label="Loading competitions..." />
        </div>
      ) : competitions.length === 0 ? (
        <div className="p-12 rounded-[12px] border border-dashed border-border-primary text-center">
          <Trophy className="w-6 h-6 text-text-muted mx-auto mb-3" />
          <p className="text-sm text-text-primary font-medium mb-1">No competitions tracked yet</p>
          {["owner", "co_owner", "admin"].includes(activeWorkspace?.my_role || "") ? (
            <>
              <p className="text-xs text-text-muted mb-4">
                Track hackathons, link projects with permission inheritance, and freeze submission snapshots.
              </p>
              <Button size="sm" variant="secondary" onClick={() => setShowCreate(true)}>
                Add first competition
              </Button>
            </>
          ) : (
            <p className="text-xs text-text-muted">
              No competitions have been shared with you yet. Ask your workspace owner to grant you access.
            </p>
          )}
        </div>
      ) : (
        <div className="border border-border-primary rounded-[12px] bg-surface-primary overflow-x-auto">
          <div className="min-w-[640px]">
          <div className="grid grid-cols-12 px-4 py-2.5 border-b border-border-subtle text-[11px] font-medium text-text-muted uppercase tracking-wider">
            <div className="col-span-5">Competition</div>
            <div className="col-span-2">Stage</div>
            <div className="col-span-2">Format</div>
            <div className="col-span-2">Deadline</div>
            <div className="col-span-1 text-right">Open</div>
          </div>
          {competitions.map((comp) => (
            <div
              key={comp.id}
              className="grid grid-cols-12 px-4 py-3 border-b border-border-subtle last:border-b-0 hover:bg-surface-hover transition-colors items-center text-xs"
            >
              <Link
                href={`/dashboard/competitions/${comp.id}`}
                className="col-span-11 grid grid-cols-11 items-center min-w-0"
              >
                <div className="col-span-5 pr-3 min-w-0">
                  <div className="font-medium text-text-primary truncate">{comp.name}</div>
                  {comp.organizer && (
                    <div className="text-[11px] text-text-muted truncate mt-0.5">{comp.organizer}</div>
                  )}
                </div>
                <div className="col-span-2 font-mono text-[11px] capitalize text-text-secondary">
                  {comp.status.replace("_", " ")}
                </div>
                <div className="col-span-2 font-mono text-[11px] capitalize text-text-muted">
                  {comp.format}
                </div>
                <div className="col-span-2 font-mono text-[11px] text-text-secondary flex items-center gap-1.5 tabular-nums">
                  {comp.submission_deadline ? (
                    (() => {
                      const urgency = getDeadlineUrgency(comp.submission_deadline, comp.status);
                      return (
                        <span
                          style={urgency.pillStyle}
                          className={`text-[10px] leading-none font-mono px-2 py-[3px] rounded-full inline-flex items-center gap-1 ${urgency.pillClassName}`}
                        >
                          <Clock className="w-2.5 h-2.5" />
                          <span>{urgency.label}</span>
                        </span>
                      );
                    })()
                  ) : (
                    <span className="text-text-muted flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      <span>{formatDeadline(comp.submission_deadline)}</span>
                    </span>
                  )}
                </div>
              </Link>
              <div className="col-span-1 flex items-center justify-end gap-1 text-text-muted">
                {canDelete && (
                  <button
                    type="button"
                    title={`Delete ${comp.name}`}
                    onClick={() => {
                      setDeleteError(null);
                      setDeleteTarget(comp);
                    }}
                    className="p-1.5 rounded-[6px] text-text-muted hover:text-semantic-danger hover:bg-semantic-danger/10 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
                <Link
                  href={`/dashboard/competitions/${comp.id}`}
                  aria-label={`Open ${comp.name}`}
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
        entityType="hackathon"
        targetName={deleteTarget?.name || ""}
        description={
          deleteTarget
            ? `This will permanently delete the hackathon "${deleteTarget.name}" along with its tracks, rounds, and submission snapshots.`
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
              `/competitions/${deleteTarget.id}?workspace_id=${activeWorkspace.id}`,
              { method: "DELETE" }
            );
            if (!res.success) {
              setDeleteError(res.error?.message || "Failed to delete hackathon.");
              return;
            }
            setDeleteTarget(null);
            await fetchCompetitions();
          } finally {
            setDeleting(false);
          }
        }}
      />

      <JsonPopulateModal<CompetitionJsonPayload>
        open={jsonOpen}
        entityType="competition"
        mode="create"
        loading={jsonSaving}
        externalError={jsonError}
        onClose={() => setJsonOpen(false)}
        onApply={async (data) => {
          if (!activeWorkspace) return;
          setJsonSaving(true);
          setJsonError(null);
          try {
            const res = await ApiClient.request<CompetitionItem>(
              `/competitions?workspace_id=${activeWorkspace.id}`,
              {
                method: "POST",
                body: JSON.stringify({
                  name: data.name.trim(),
                  slug: (data.slug && toSlug(data.slug)) || `${toSlug(data.name)}-${Date.now().toString(36).slice(-4)}`,
                  organizer: data.organizer || null,
                  short_description: data.short_description || null,
                  official_website: data.official_website || null,
                  registration_url: data.registration_url || null,
                  submission_url: data.submission_url || null,
                  status: data.status || "discovered",
                  format: data.format || "online",
                  location: data.location || null,
                  prize_pool: data.prize_pool || null,
                  rules_summary: data.rules_summary || null,
                  judging_criteria: data.judging_criteria || null,
                  team_size_min: data.team_size_min || 1,
                  team_size_max: data.team_size_max || 4,
                  registration_deadline: data.registration_deadline || null,
                  competition_start_at: data.competition_start_at || null,
                  competition_end_at: data.competition_end_at || null,
                  submission_deadline: data.submission_deadline || null,
                  custom_field_values: {
                    important_links: (data.important_links || []).filter((l) => l?.url?.trim()),
                  },
                }),
              }
            );
            if (!res.success || !res.data) {
              setJsonError(res.error?.message || "Failed to create hackathon from JSON.");
              return;
            }
            const compId = res.data.id;
            const trackCalls = (data.tracks || [])
              .filter((t) => t?.name?.trim())
              .map((t) =>
                ApiClient.request(`/competitions/${compId}/tracks?workspace_id=${activeWorkspace.id}`, {
                  method: "POST",
                  body: JSON.stringify({
                    name: t.name.trim(),
                    description: t.description || null,
                    prize_details: t.prize_details || null,
                  }),
                })
              );
            const roundCalls = (data.rounds || [])
              .filter((r) => r?.name?.trim())
              .map((r, idx) =>
                ApiClient.request(`/competitions/${compId}/rounds?workspace_id=${activeWorkspace.id}`, {
                  method: "POST",
                  body: JSON.stringify({
                    name: r.name.trim(),
                    round_order: r.round_order || idx + 1,
                    deadline: r.deadline || null,
                    deliverables: r.deliverables || null,
                  }),
                })
              );
            await Promise.all([...trackCalls, ...roundCalls]);
            setJsonOpen(false);
            router.push(`/dashboard/competitions/${compId}`);
          } finally {
            setJsonSaving(false);
          }
        }}
      />
    </div>
  );
}
