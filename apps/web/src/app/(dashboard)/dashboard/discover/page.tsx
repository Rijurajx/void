"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  Bot,
  Check,
  Compass,
  Edit2,
  ExternalLink,
  EyeOff,
  Globe,
  Layers,
  Loader2,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Trash2,
  Trophy,
  X,
} from "lucide-react";
import { ApiClient } from "@/lib/api";
import { getDeadlineUrgency } from "@/lib/deadlines";
import { useWorkspace } from "@/components/providers/workspace-provider";

interface DiscoverSource {
  id: string;
  name: string;
  url: string;
  is_active: boolean;
  last_synced_at?: string | null;
  last_sync_status?: string | null;
  last_sync_error?: string | null;
  last_item_count: number;
  created_at: string;
  updated_at: string;
}

interface DiscoverItem {
  id: string;
  source_id?: string | null;
  source_name: string;
  source_url: string;
  title: string;
  event_url: string;
  organizer?: string | null;
  summary?: string | null;
  prize_pool?: string | null;
  format: string;
  location?: string | null;
  deadline_at?: string | null;
  start_at?: string | null;
  published_at?: string | null;
  discovered_at: string;
  days_left?: number | null;
  tags: string[];
  status: "new" | "interested" | "not_interested" | "imported";
  imported_competition_id?: string | null;
}

interface SyncSummary {
  sources_synced: number;
  items_discovered: number;
  items_updated: number;
  errors: string[];
}

const DOMAIN_TAGS = [
  "Web Dev",
  "AI",
  "Agentic AI",
  "Web3",
  "Game Dev",
  "Mobile",
  "Cybersecurity",
  "Cloud",
  "Data Science",
  "Hardware",
  "Open Source",
  "FinTech",
  "HealthTech",
];

const QUICK_PRESETS = [
  { name: "Devpost", url: "https://devpost.com/hackathons" },
  { name: "Hack2skill", url: "https://hack2skill.com/" },
  { name: "Unstop", url: "https://unstop.com/hackathons" },
  { name: "Hack4Hack", url: "https://hack4hack.com/" },
];

const GEMINI_DISCOVER_MODELS = [
  { id: "gemini-3-flash-preview", label: "gemini-3-flash-preview" },
  { id: "gemini-2.5-flash", label: "gemini-2.5-flash" },
  { id: "gemini-2.0-flash", label: "gemini-2.0-flash" },
  { id: "gemini-3.5-flash", label: "gemini-3.5-flash" },
  { id: "gemini-4-hydrogen", label: "gemini-4-hydrogen" },
  { id: "gemini-3.8-flash", label: "gemini-3.8-flash" },
];

type TabMode = "feed" | "interested" | "not_interested";
type SortMode = "latest" | "days_left_desc" | "days_left_asc";

export default function DiscoverPage() {
  const { activeWorkspace } = useWorkspace();

  const [sources, setSources] = useState<DiscoverSource[]>([]);
  const [items, setItems] = useState<DiscoverItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncBanner, setSyncBanner] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Filters & sorting
  const [tab, setTab] = useState<TabMode>("feed");
  const [sort, setSort] = useState<SortMode>("latest");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [sourceFilter, setSourceFilter] = useState<string>("all");
  const [query, setQuery] = useState("");

  // Sources Manager
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [newSourceName, setNewSourceName] = useState("");
  const [newSourceUrl, setNewSourceUrl] = useState("");
  const [addingSource, setAddingSource] = useState(false);
  const [editingSourceId, setEditingSourceId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editUrl, setEditUrl] = useState("");
  const [syncingSourceId, setSyncingSourceId] = useState<string | null>(null);

  // Per-item busy state
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [autoSyncEnabled, setAutoSyncEnabled] = useState(false);
  const [selectedModel, setSelectedModel] = useState("gemini-3-flash-preview");

  const autoSyncedOnce = useRef(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setAutoSyncEnabled(localStorage.getItem("void_discover_auto_sync") === "true");
      const savedModel = localStorage.getItem("void_discover_model");
      if (savedModel) setSelectedModel(savedModel);
    }
  }, []);

  const handleModelChange = (nextModel: string) => {
    setSelectedModel(nextModel);
    if (typeof window !== "undefined") {
      localStorage.setItem("void_discover_model", nextModel);
    }
  };

  const toggleAutoSync = () => {
    const next = !autoSyncEnabled;
    setAutoSyncEnabled(next);
    if (typeof window !== "undefined") {
      localStorage.setItem("void_discover_auto_sync", String(next));
    }
  };

  const loadSources = useCallback(async () => {
    const qs = activeWorkspace?.id ? `?workspace_id=${activeWorkspace.id}` : "";
    const res = await ApiClient.request<DiscoverSource[]>(`/discover/sources${qs}`);
    if (res.success && res.data) {
      setSources(res.data);
      return res.data;
    }
    return [];
  }, [activeWorkspace?.id]);

  const loadItems = useCallback(async () => {
    const params = new URLSearchParams();
    params.set("sort", sort);
    if (activeWorkspace?.id) params.set("workspace_id", activeWorkspace.id);
    if (tab === "interested") params.set("status", "interested");
    if (tab === "not_interested") params.set("status", "not_interested");
    if (sourceFilter !== "all") params.set("source_id", sourceFilter);
    if (selectedTags.length > 0) params.set("tags", selectedTags.join(","));
    if (query.trim()) params.set("q", query.trim());

    const res = await ApiClient.request<DiscoverItem[]>(`/discover/items?${params.toString()}`);
    if (res.success && res.data) {
      setItems(res.data);
    } else if (res.error) {
      setErrorMsg(res.error.message || "Failed to load discovered events.");
    }
  }, [sort, tab, sourceFilter, selectedTags, query, activeWorkspace?.id]);

  const syncAll = useCallback(
    async (silent = false) => {
      setSyncing(true);
      if (!silent) {
        setSyncBanner(null);
        setErrorMsg(null);
      }
      const params = new URLSearchParams({ model: selectedModel });
      if (activeWorkspace?.id) params.set("workspace_id", activeWorkspace.id);
      const res = await ApiClient.request<SyncSummary>(
        `/discover/sync?${params.toString()}`,
        { method: "POST" }
      );
      setSyncing(false);
      if (res.success && res.data) {
        const d = res.data;
        if (!silent) {
          const errNote = d.errors.length > 0 ? ` (${d.errors.length} site warning)` : "";
          setSyncBanner(
            `Synced ${d.sources_synced} source${d.sources_synced === 1 ? "" : "s"} · ${d.items_discovered} new, ${d.items_updated} updated${errNote}`
          );
        }
        await Promise.all([loadSources(), loadItems()]);
      } else if (!silent && res.error) {
        setErrorMsg(res.error.message || "Failed to sync sources.");
      }
    },
    [loadSources, loadItems, selectedModel, activeWorkspace?.id]
  );

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      const loadedSources = await loadSources();
      await loadItems();
      if (!mounted) return;
      setLoading(false);

      // Auto-sync only when explicitly enabled by the user
      if (autoSyncEnabled && !autoSyncedOnce.current && loadedSources.length > 0) {
        const sixHoursAgo = Date.now() - 6 * 60 * 60 * 1000;
        const needsSync = loadedSources.some(
          (s) =>
            s.is_active &&
            (!s.last_synced_at || new Date(s.last_synced_at).getTime() < sixHoursAgo)
        );
        if (needsSync) {
          autoSyncedOnce.current = true;
          syncAll(true);
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, [loadSources, loadItems, syncAll, autoSyncEnabled]);

  const handleAddSource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSourceUrl.trim()) return;
    setAddingSource(true);
    setErrorMsg(null);
    const params = new URLSearchParams({ auto_sync: "true", model: selectedModel });
    if (activeWorkspace?.id) params.set("workspace_id", activeWorkspace.id);
    const res = await ApiClient.request<DiscoverSource>(
      `/discover/sources?${params.toString()}`,
      {
        method: "POST",
        body: JSON.stringify({
          name: newSourceName.trim() || undefined,
          url: newSourceUrl.trim(),
          is_active: true,
        }),
      }
    );
    setAddingSource(false);
    if (res.success && res.data) {
      setNewSourceName("");
      setNewSourceUrl("");
      setSyncBanner(`Added "${res.data.name}" and synced ${res.data.last_item_count} events.`);
      await Promise.all([loadSources(), loadItems()]);
    } else {
      setErrorMsg(res.error?.message || "Could not add website source.");
    }
  };

  const handleQuickPreset = async (preset: { name: string; url: string }) => {
    setAddingSource(true);
    setErrorMsg(null);
    const params = new URLSearchParams({ auto_sync: "true", model: selectedModel });
    if (activeWorkspace?.id) params.set("workspace_id", activeWorkspace.id);
    const res = await ApiClient.request<DiscoverSource>(
      `/discover/sources?${params.toString()}`,
      {
        method: "POST",
        body: JSON.stringify({ name: preset.name, url: preset.url, is_active: true }),
      }
    );
    setAddingSource(false);
    if (res.success && res.data) {
      setSyncBanner(`Added "${res.data.name}" (${res.data.last_item_count} events discovered).`);
      await Promise.all([loadSources(), loadItems()]);
    } else {
      setErrorMsg(res.error?.message || `Could not add ${preset.name}.`);
    }
  };

  const startEditSource = (src: DiscoverSource) => {
    setEditingSourceId(src.id);
    setEditName(src.name);
    setEditUrl(src.url);
  };

  const saveEditSource = async (id: string) => {
    setErrorMsg(null);
    const qs = activeWorkspace?.id ? `?workspace_id=${activeWorkspace.id}` : "";
    const res = await ApiClient.request<DiscoverSource>(`/discover/sources/${id}${qs}`, {
      method: "PATCH",
      body: JSON.stringify({ name: editName.trim(), url: editUrl.trim() }),
    });
    if (res.success) {
      setEditingSourceId(null);
      await Promise.all([loadSources(), loadItems()]);
    } else {
      setErrorMsg(res.error?.message || "Failed to update source.");
    }
  };

  const toggleSourceActive = async (src: DiscoverSource) => {
    const qs = activeWorkspace?.id ? `?workspace_id=${activeWorkspace.id}` : "";
    const res = await ApiClient.request<DiscoverSource>(`/discover/sources/${src.id}${qs}`, {
      method: "PATCH",
      body: JSON.stringify({ is_active: !src.is_active }),
    });
    if (res.success) {
      loadSources();
    }
  };

  const deleteSource = async (id: string) => {
    const qs = activeWorkspace?.id ? `?workspace_id=${activeWorkspace.id}` : "";
    const res = await ApiClient.request(`/discover/sources/${id}${qs}`, { method: "DELETE" });
    if (res.success) {
      if (sourceFilter === id) setSourceFilter("all");
      await Promise.all([loadSources(), loadItems()]);
    }
  };

  const syncSingleSource = async (id: string) => {
    setSyncingSourceId(id);
    setErrorMsg(null);
    const params = new URLSearchParams({ model: selectedModel });
    if (activeWorkspace?.id) params.set("workspace_id", activeWorkspace.id);
    const res = await ApiClient.request<SyncSummary>(
      `/discover/sources/${id}/sync?${params.toString()}`,
      {
        method: "POST",
      }
    );
    setSyncingSourceId(null);
    if (res.success && res.data) {
      setSyncBanner(
        `Synced source · ${res.data.items_discovered} new, ${res.data.items_updated} updated`
      );
      await Promise.all([loadSources(), loadItems()]);
    } else {
      setErrorMsg(res.error?.message || "Failed to sync source.");
    }
  };

  const updateInterest = async (
    item: DiscoverItem,
    nextStatus: "new" | "interested" | "not_interested"
  ) => {
    setBusyItemId(item.id);
    const qs = activeWorkspace?.id ? `?workspace_id=${activeWorkspace.id}` : "";
    const res = await ApiClient.request<DiscoverItem>(`/discover/items/${item.id}/interest${qs}`, {
      method: "PATCH",
      body: JSON.stringify({ status: nextStatus }),
    });
    setBusyItemId(null);
    if (res.success && res.data) {
      if (
        (tab === "feed" && nextStatus === "not_interested") ||
        (tab === "interested" && nextStatus !== "interested") ||
        (tab === "not_interested" && nextStatus !== "not_interested")
      ) {
        setItems((prev) => prev.filter((x) => x.id !== item.id));
      } else {
        setItems((prev) => prev.map((x) => (x.id === item.id ? res.data! : x)));
      }
    }
  };

  const trackInWorkspace = async (item: DiscoverItem) => {
    if (!activeWorkspace) return;
    setBusyItemId(item.id);
    const res = await ApiClient.request<DiscoverItem>(`/discover/items/${item.id}/track`, {
      method: "POST",
      body: JSON.stringify({ workspace_id: activeWorkspace.id }),
    });
    setBusyItemId(null);
    if (res.success && res.data) {
      setItems((prev) => prev.map((x) => (x.id === item.id ? res.data! : x)));
      setSyncBanner(`Added "${item.title}" to ${activeWorkspace.name} → Hackathons & Events.`);
    } else {
      setErrorMsg(res.error?.message || "Failed to add event to workspace.");
    }
  };

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const availableTags = useMemo(() => {
    const set = new Set<string>(DOMAIN_TAGS);
    items.forEach((it) => it.tags?.forEach((t) => set.add(t)));
    return Array.from(set);
  }, [items]);

  const savedUrlsLower = useMemo(
    () => new Set(sources.map((s) => s.url.toLowerCase().replace(/\/+$/, ""))),
    [sources]
  );

  const renderDeadlinePill = (item: DiscoverItem) => {
    if (item.deadline_at) {
      const u = getDeadlineUrgency(item.deadline_at);
      const label =
        u.daysLeft < 0
          ? "Ended"
          : u.daysLeft === 0
          ? "Due today"
          : `${u.daysLeft} ${u.daysLeft === 1 ? "day" : "days"} remaining`;
      return (
        <span
          className={`text-[10px] font-mono px-2.5 py-0.5 rounded-full flex-shrink-0 ${
            u.daysLeft < 0
              ? "border border-border-subtle bg-surface-secondary text-text-muted"
              : u.pillClassName
          }`}
          style={u.daysLeft >= 0 ? u.pillStyle : undefined}
        >
          {label}
        </span>
      );
    }
    return (
      <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full border border-border-subtle bg-surface-secondary text-text-muted flex-shrink-0">
        Rolling / TBA
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-border-subtle">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-text-primary flex items-center gap-2">
            <Compass className="w-5 h-5 text-text-secondary" />
            <span>Discover</span>
          </h1>
          <p className="text-xs text-text-secondary mt-1">
            Track hackathon &amp; event websites, filter by domain, and triage opportunities.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSourcesOpen((v) => !v)}
            className={`px-3 py-1.5 rounded-[6px] border text-xs font-medium flex items-center gap-1.5 transition-colors ${
              sourcesOpen
                ? "border-border-strong bg-surface-elevated text-text-primary"
                : "border-border-primary bg-surface-secondary text-text-secondary hover:text-text-primary hover:border-border-strong"
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Saved Websites ({sources.length})</span>
          </button>

          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-[6px] border border-border-primary bg-surface-primary">
            <Bot className="w-3.5 h-3.5 text-text-muted flex-shrink-0" />
            <select
              value={selectedModel}
              onChange={(e) => handleModelChange(e.target.value)}
              aria-label="Gemini model for Discover"
              className="bg-transparent text-[11px] font-mono text-text-primary focus:outline-none"
            >
              {GEMINI_DISCOVER_MODELS.map((m) => (
                <option key={m.id} value={m.id} className="bg-surface-primary text-text-primary">
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={toggleAutoSync}
            title="Optional background sync on page load (>6h stale)"
            className={`px-3 py-1.5 rounded-[6px] border text-[11px] font-mono transition-colors ${
              autoSyncEnabled
                ? "border-border-strong bg-surface-elevated text-text-primary"
                : "border-border-primary bg-surface-primary text-text-muted hover:text-text-secondary"
            }`}
          >
            Auto-sync: {autoSyncEnabled ? "On" : "Off"}
          </button>

          <button
            type="button"
            onClick={() => syncAll(false)}
            disabled={syncing || sources.length === 0}
            className="px-3 py-1.5 rounded-[6px] bg-white text-[#080809] hover:bg-zinc-200 disabled:opacity-50 text-xs font-medium flex items-center gap-1.5 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`} />
            <span>{syncing ? "Syncing..." : "Sync Latest"}</span>
          </button>
        </div>
      </div>

      {/* Status / Error Banners */}
      {syncBanner && (
        <div className="px-3.5 py-2.5 rounded-[8px] border border-border-primary bg-surface-secondary flex items-center justify-between gap-3 text-xs text-text-primary">
          <span className="font-mono text-[11px]">{syncBanner}</span>
          <button
            type="button"
            onClick={() => setSyncBanner(null)}
            className="text-text-muted hover:text-text-primary"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="px-3.5 py-2.5 rounded-[8px] border border-semantic-danger/40 bg-semantic-danger/10 flex items-center justify-between gap-3 text-xs text-semantic-danger">
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg(null)}>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Saved Website Sources Panel */}
      {(sourcesOpen || (!loading && sources.length === 0)) && (
        <section className="rounded-[10px] border border-border-primary bg-surface-primary p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h2 className="text-sm font-medium text-text-primary">Tracked Hackathon Websites</h2>
              <p className="text-[11px] text-text-muted mt-0.5">
                Add, edit, pause, or remove any public hackathon/event listing URL.
              </p>
            </div>
            {sources.length > 0 && (
              <button
                type="button"
                onClick={() => setSourcesOpen(false)}
                className="text-[11px] font-mono text-text-muted hover:text-text-primary self-start sm:self-auto"
              >
                Collapse
              </button>
            )}
          </div>

          {/* Add new source form */}
          <form onSubmit={handleAddSource} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <input
              type="text"
              value={newSourceName}
              onChange={(e) => setNewSourceName(e.target.value)}
              placeholder="Label (optional, e.g. Devpost)"
              className="sm:col-span-3 px-3 py-2 rounded-[6px] bg-surface-secondary border border-border-primary text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:border-border-strong"
            />
            <input
              type="url"
              required
              value={newSourceUrl}
              onChange={(e) => setNewSourceUrl(e.target.value)}
              placeholder="https://devpost.com/hackathons"
              className="sm:col-span-7 px-3 py-2 rounded-[6px] bg-surface-secondary border border-border-primary text-xs text-text-primary font-mono placeholder:text-text-muted focus:outline-none focus:border-border-strong"
            />
            <button
              type="submit"
              disabled={addingSource}
              className="sm:col-span-2 px-3 py-2 rounded-[6px] bg-white text-[#080809] hover:bg-zinc-200 disabled:opacity-50 text-xs font-medium flex items-center justify-center gap-1.5"
            >
              {addingSource ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Plus className="w-3.5 h-3.5" />
              )}
              <span>Add &amp; Sync</span>
            </button>
          </form>

          {/* Quick-add presets */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-[10px] font-mono uppercase tracking-wider text-text-muted">
              Quick Add:
            </span>
            {QUICK_PRESETS.map((preset) => {
              const alreadySaved = savedUrlsLower.has(
                preset.url.toLowerCase().replace(/\/+$/, "")
              );
              return (
                <button
                  key={preset.url}
                  type="button"
                  disabled={alreadySaved || addingSource}
                  onClick={() => handleQuickPreset(preset)}
                  className="px-2.5 py-1 rounded-full border border-border-primary bg-surface-secondary hover:border-border-strong text-[11px] font-mono text-text-secondary hover:text-text-primary disabled:opacity-40 flex items-center gap-1 transition-colors"
                >
                  {alreadySaved ? <Check className="w-3 h-3 text-semantic-success" /> : <Plus className="w-3 h-3" />}
                  <span>{preset.name}</span>
                </button>
              );
            })}
          </div>

          {/* Saved sources list */}
          {sources.length > 0 && (
            <div className="divide-y divide-border-subtle border border-border-subtle rounded-[8px] bg-surface-secondary/40">
              {sources.map((src) => (
                <div key={src.id} className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  {editingSourceId === src.id ? (
                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-12 gap-2">
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="sm:col-span-4 px-2.5 py-1.5 rounded-[5px] bg-surface-primary border border-border-strong text-xs text-text-primary"
                      />
                      <input
                        type="url"
                        value={editUrl}
                        onChange={(e) => setEditUrl(e.target.value)}
                        className="sm:col-span-6 px-2.5 py-1.5 rounded-[5px] bg-surface-primary border border-border-strong text-xs font-mono text-text-primary"
                      />
                      <div className="sm:col-span-2 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => saveEditSource(src.id)}
                          className="px-2.5 py-1.5 rounded-[5px] bg-white text-[#080809] text-xs font-medium"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingSourceId(null)}
                          className="px-2 py-1.5 rounded-[5px] border border-border-primary text-xs text-text-secondary"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                              !src.is_active
                                ? "bg-text-muted"
                                : src.last_sync_status === "error"
                                ? "bg-semantic-danger"
                                : "bg-semantic-success"
                            }`}
                          />
                          <span className="text-xs font-medium text-text-primary truncate">
                            {src.name}
                          </span>
                          <span className="text-[10px] font-mono text-text-muted">
                            {src.last_item_count} events
                          </span>
                        </div>
                        <div className="text-[11px] font-mono text-text-muted truncate">
                          {src.url}
                        </div>
                        {src.last_sync_error && (
                          <div className="text-[10px] text-semantic-warning truncate">
                            {src.last_sync_error}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <button
                          type="button"
                          onClick={() => toggleSourceActive(src)}
                          className="px-2 py-1 rounded-[5px] border border-border-primary text-[11px] font-mono text-text-secondary hover:text-text-primary"
                        >
                          {src.is_active ? "Active" : "Paused"}
                        </button>
                        <button
                          type="button"
                          onClick={() => syncSingleSource(src.id)}
                          disabled={syncingSourceId === src.id}
                          title="Sync this website"
                          className="p-1.5 rounded-[5px] border border-border-primary text-text-secondary hover:text-text-primary disabled:opacity-40"
                        >
                          <RefreshCw
                            className={`w-3.5 h-3.5 ${syncingSourceId === src.id ? "animate-spin" : ""}`}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => startEditSource(src)}
                          title="Edit website"
                          className="p-1.5 rounded-[5px] border border-border-primary text-text-secondary hover:text-text-primary"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteSource(src.id)}
                          title="Delete website"
                          className="p-1.5 rounded-[5px] border border-border-primary text-text-secondary hover:text-semantic-danger"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Filter & Sort Controls */}
      <div className="space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Tabs */}
          <div className="inline-flex items-center p-1 rounded-[8px] border border-border-primary bg-surface-primary self-start">
            {(
              [
                { id: "feed", label: "Discover Feed" },
                { id: "interested", label: "Interested" },
                { id: "not_interested", label: "Dismissed" },
              ] as { id: TabMode; label: string }[]
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3 py-1.5 rounded-[6px] text-xs font-medium transition-colors ${
                  tab === t.id
                    ? "bg-surface-elevated text-text-primary border border-border-subtle"
                    : "text-text-secondary hover:text-text-primary"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Search, Source Filter, Sort */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:flex-initial min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-text-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search hackathons, organizers..."
                className="w-full pl-8 pr-3 py-1.5 rounded-[6px] bg-surface-primary border border-border-primary text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:border-border-strong"
              />
            </div>

            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-[6px] bg-surface-primary border border-border-primary text-xs text-text-secondary focus:outline-none"
            >
              <option value="all">All Websites</option>
              {sources.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-[6px] bg-surface-primary border border-border-primary">
              <SlidersHorizontal className="w-3.5 h-3.5 text-text-muted" />
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortMode)}
                className="bg-transparent text-xs text-text-primary focus:outline-none"
              >
                <option value="latest">Latest to Oldest</option>
                <option value="days_left_desc">Most Days Left → Least</option>
                <option value="days_left_asc">Least Days Left → Most</option>
              </select>
            </div>
          </div>
        </div>

        {/* Domain Tag Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedTags([])}
            className={`px-2.5 py-1 rounded-full text-[11px] font-mono border transition-colors ${
              selectedTags.length === 0
                ? "bg-white text-[#080809] border-white font-medium"
                : "bg-surface-primary text-text-secondary border-border-primary hover:border-border-strong"
            }`}
          >
            All Domains
          </button>
          {availableTags.map((tag) => {
            const active = selectedTags.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                onClick={() => toggleTag(tag)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-mono border transition-colors ${
                  active
                    ? "bg-white text-[#080809] border-white font-medium"
                    : "bg-surface-primary text-text-secondary border-border-primary hover:border-border-strong hover:text-text-primary"
                }`}
              >
                {tag}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results List */}
      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center gap-2 text-xs text-text-muted font-mono">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>Loading Discover feed...</span>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-[10px] border border-border-primary bg-surface-primary p-10 text-center space-y-3">
          <Compass className="w-7 h-7 text-text-muted mx-auto" />
          <div className="text-sm font-medium text-text-primary">
            {sources.length === 0
              ? "No websites tracked yet"
              : tab === "interested"
              ? "No interested events yet"
              : tab === "not_interested"
              ? "No dismissed events"
              : "No matching hackathons found"}
          </div>
          <p className="text-xs text-text-secondary max-w-md mx-auto">
            {sources.length === 0
              ? "Add Devpost, Hack2skill, Unstop, Hack4Hack, or any custom hackathon website above and click Sync Latest."
              : "Try clearing domain filters, switching tabs, or clicking Sync Latest to fetch newly launched events."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((item) => {
            const isInterested = item.status === "interested" || item.status === "imported";
            const busy = busyItemId === item.id;
            return (
              <article
                key={item.id}
                className={`rounded-[10px] border p-4 flex flex-col justify-between gap-4 transition-colors ${
                  isInterested
                    ? "border-border-strong bg-surface-elevated/70"
                    : "border-border-primary bg-surface-primary hover:border-border-strong"
                }`}
              >
                <div className="space-y-2.5">
                  {/* Top metadata row */}
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded border border-border-subtle bg-surface-secondary text-text-secondary truncate max-w-[140px]">
                        {item.source_name}
                      </span>
                      <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded border border-border-subtle text-text-muted">
                        {item.format}
                      </span>
                      {isInterested && (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/10 text-white border border-white/20">
                          Interested
                        </span>
                      )}
                    </div>
                    {renderDeadlinePill(item)}
                  </div>

                  {/* Title & organizer */}
                  <div>
                    <a
                      href={item.event_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-medium text-text-primary hover:text-white inline-flex items-start gap-1.5 group"
                    >
                      <span>{item.title}</span>
                      <ExternalLink className="w-3.5 h-3.5 text-text-muted group-hover:text-text-primary flex-shrink-0 mt-0.5" />
                    </a>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-[11px] font-mono text-text-muted">
                      {item.organizer && <span>{item.organizer}</span>}
                      {item.prize_pool && (
                        <span className="inline-flex items-center gap-1 text-text-secondary">
                          <Trophy className="w-3 h-3" />
                          {item.prize_pool}
                        </span>
                      )}
                      {item.deadline_at && (
                        <span>
                          Due {new Date(item.deadline_at).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Summary */}
                  {item.summary && (
                    <p className="text-xs text-text-secondary leading-relaxed line-clamp-3">
                      {item.summary}
                    </p>
                  )}

                  {/* Tags */}
                  {item.tags && item.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {item.tags.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => toggleTag(tag)}
                          className="text-[10px] font-mono px-2 py-0.5 rounded border border-border-subtle bg-surface-secondary text-text-secondary hover:text-text-primary"
                        >
                          {tag}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Action Row */}
                <div className="pt-3 border-t border-border-subtle flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {tab === "not_interested" ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => updateInterest(item, "new")}
                        className="px-2.5 py-1 rounded-[5px] border border-border-primary bg-surface-secondary hover:border-border-strong text-xs text-text-primary flex items-center gap-1.5"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Restore to Feed</span>
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            updateInterest(
                              item,
                              item.status === "interested" ? "new" : "interested"
                            )
                          }
                          className={`px-2.5 py-1 rounded-[5px] border text-xs flex items-center gap-1.5 transition-colors ${
                            item.status === "interested"
                              ? "bg-white text-[#080809] border-white font-medium"
                              : "border-border-primary bg-surface-secondary text-text-secondary hover:text-text-primary hover:border-border-strong"
                          }`}
                        >
                          <Bookmark className="w-3 h-3" />
                          <span>{item.status === "interested" ? "Interested ✓" : "Interested"}</span>
                        </button>

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => updateInterest(item, "not_interested")}
                          className="px-2.5 py-1 rounded-[5px] border border-border-primary bg-surface-secondary text-xs text-text-muted hover:text-semantic-danger hover:border-semantic-danger/40 flex items-center gap-1.5 transition-colors"
                        >
                          <EyeOff className="w-3 h-3" />
                          <span>Not Interested</span>
                        </button>
                      </>
                    )}
                  </div>

                  {item.imported_competition_id ? (
                    <Link
                      href={`/dashboard/competitions/${item.imported_competition_id}`}
                      className="px-2.5 py-1 rounded-[5px] border border-border-strong bg-surface-secondary text-[11px] font-mono text-text-primary hover:bg-surface-elevated flex items-center gap-1"
                    >
                      <Layers className="w-3 h-3" />
                      <span>Tracked →</span>
                    </Link>
                  ) : (
                    activeWorkspace &&
                    tab !== "not_interested" && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => trackInWorkspace(item)}
                        className="px-2.5 py-1 rounded-[5px] border border-border-primary bg-surface-secondary hover:border-border-strong text-[11px] font-mono text-text-secondary hover:text-text-primary flex items-center gap-1 transition-colors"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Add to Workspace</span>
                      </button>
                    )
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
