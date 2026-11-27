"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Trophy, Plus, ArrowUpRight, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DateTimePicker } from "@/components/ui/date-time-picker";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { ApiClient } from "@/lib/api";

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

export default function CompetitionsPage() {
  const { activeWorkspace } = useWorkspace();
  const [competitions, setCompetitions] = useState<CompetitionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [organizer, setOrganizer] = useState("");
  const [format, setFormat] = useState("online");
  const [prizePool, setPrizePool] = useState("");
  const [deadline, setDeadline] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchCompetitions = useCallback(async () => {
    if (!activeWorkspace) return;
    setLoading(true);
    try {
      const res = await ApiClient.request<CompetitionItem[]>(
        `/competitions?workspace_id=${activeWorkspace.id}`
      );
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
    } finally {
      setSubmitting(false);
    }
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
        <Button size="sm" onClick={() => setShowCreate((v) => !v)} className="gap-1.5">
          <Plus className="w-3.5 h-3.5" />
          <span>{showCreate ? "Cancel" : "Add Competition"}</span>
        </Button>
      </div>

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
        <div className="text-xs font-mono text-text-muted py-8">Loading competitions...</div>
      ) : competitions.length === 0 ? (
        <div className="p-12 rounded-[12px] border border-dashed border-border-primary text-center">
          <Trophy className="w-6 h-6 text-text-muted mx-auto mb-3" />
          <p className="text-sm text-text-primary font-medium mb-1">No competitions tracked yet</p>
          <p className="text-xs text-text-muted mb-4">
            Track hackathons, link projects with permission inheritance, and freeze submission snapshots.
          </p>
          <Button size="sm" variant="secondary" onClick={() => setShowCreate(true)}>
            Add first competition
          </Button>
        </div>
      ) : (
        <div className="border border-border-primary rounded-[12px] bg-surface-primary overflow-hidden">
          <div className="grid grid-cols-12 px-4 py-2.5 border-b border-border-subtle text-[11px] font-medium text-text-muted uppercase tracking-wider">
            <div className="col-span-5">Competition</div>
            <div className="col-span-2">Stage</div>
            <div className="col-span-2">Format</div>
            <div className="col-span-2">Deadline</div>
            <div className="col-span-1 text-right">Open</div>
          </div>
          {competitions.map((comp) => (
            <Link
              key={comp.id}
              href={`/dashboard/competitions/${comp.id}`}
              className="grid grid-cols-12 px-4 py-3 border-b border-border-subtle last:border-b-0 hover:bg-surface-hover transition-colors items-center text-xs"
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
              <div className="col-span-2 font-mono text-[11px] text-text-secondary flex items-center gap-1 tabular-nums">
                <Clock className="w-3 h-3 text-text-muted" />
                <span>{formatDeadline(comp.submission_deadline)}</span>
              </div>
              <div className="col-span-1 flex justify-end text-text-muted">
                <ArrowUpRight className="w-4 h-4" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
