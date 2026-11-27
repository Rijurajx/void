"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Calendar,
  CheckSquare,
  FolderKanban,
  Search,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { ApiClient } from "@/lib/api";

export type SearchCategory = "project" | "competition" | "task" | "event" | "member";

interface SearchResultItem {
  id: string;
  category: SearchCategory;
  title: string;
  subtitle?: string | null;
  url: string;
}

interface CommandSearchModalProps {
  open: boolean;
  onClose: () => void;
  workspaceId?: string;
  workspaceName?: string;
}

const FILTER_OPTIONS: { key: SearchCategory; label: string }[] = [
  { key: "project", label: "Projects" },
  { key: "competition", label: "Competitions" },
  { key: "task", label: "Tasks" },
  { key: "event", label: "Events" },
  { key: "member", label: "Members" },
];

const CATEGORY_META: Record<
  SearchCategory,
  { label: string; icon: React.ComponentType<{ className?: string }> }
> = {
  project: { label: "Project", icon: FolderKanban },
  competition: { label: "Competition", icon: Trophy },
  task: { label: "Task", icon: CheckSquare },
  event: { label: "Event", icon: Calendar },
  member: { label: "Member", icon: Users },
};

export function CommandSearchModal({
  open,
  onClose,
  workspaceId,
  workspaceName,
}: CommandSearchModalProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<SearchCategory[]>([]);
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [shouldRender, setShouldRender] = useState(open);
  const [visible, setVisible] = useState(false);

  // Smooth mount/unmount animation lifecycle
  useEffect(() => {
    if (open) {
      setShouldRender(true);
      setActiveIndex(0);
      let innerTimer: ReturnType<typeof setTimeout> | undefined;
      const raf = requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setVisible(true);
        });
      });
      innerTimer = setTimeout(() => inputRef.current?.focus(), 60);
      return () => {
        cancelAnimationFrame(raf);
        if (innerTimer) clearTimeout(innerTimer);
      };
    } else {
      setVisible(false);
      const timer = setTimeout(() => setShouldRender(false), 220);
      return () => clearTimeout(timer);
    }
  }, [open]);

  // Fetch CapBAC-filtered search results whenever query or selectedCategories change
  const runSearch = useCallback(async () => {
    if (!open || !workspaceId) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({
        workspace_id: workspaceId,
        q: query.trim(),
      });
      if (selectedCategories.length > 0) {
        params.set("types", selectedCategories.join(","));
      }
      const res = await ApiClient.request<SearchResultItem[]>(
        `/search?${params.toString()}`
      );
      if (res.success && res.data) {
        setResults(res.data);
        setActiveIndex(0);
      }
    } finally {
      setLoading(false);
    }
  }, [open, workspaceId, query, selectedCategories]);

  useEffect(() => {
    if (!open) return;
    const handle = setTimeout(() => {
      runSearch();
    }, 120);
    return () => clearTimeout(handle);
  }, [open, runSearch]);

  const toggleCategory = (cat: SearchCategory) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const navigateTo = (item: SearchResultItem) => {
    onClose();
    router.push(item.url);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (results.length === 0 ? 0 : (i + 1) % results.length));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) =>
        results.length === 0 ? 0 : (i - 1 + results.length) % results.length
      );
    } else if (e.key === "Enter" && results[activeIndex]) {
      e.preventDefault();
      navigateTo(results[activeIndex]);
    }
  };

  if (!shouldRender) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md transition-opacity duration-200 ease-out ${
        visible ? "opacity-100" : "opacity-0 pointer-events-none"
      }`}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Global workspace search"
    >
      <div
        className={`w-full max-w-2xl rounded-[12px] border border-border-primary bg-surface-elevated shadow-elevation-modal overflow-hidden flex flex-col transform-gpu transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          visible
            ? "translate-y-0 scale-100 opacity-100"
            : "translate-y-12 scale-[0.98] opacity-0"
        }`}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Search Bar */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border-subtle">
          <Search className="w-4 h-4 text-text-muted flex-shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${workspaceName || "workspace"} projects, competitions, tasks, events, members...`}
            className="flex-1 bg-transparent text-sm text-text-primary placeholder:text-text-muted focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="p-1 rounded-[4px] text-text-muted hover:text-text-primary hover:bg-surface-hover transition-colors"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="text-[10px] font-mono px-1.5 py-0.5 rounded border border-border-subtle bg-surface-primary text-text-muted hover:text-text-primary"
          >
            ESC
          </button>
        </div>

        {/* Edge-to-Edge Multi-Select Filter Pill Slider */}
        <div className="w-full border-b border-border-subtle bg-surface-primary/70 px-4 py-2 overflow-x-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedCategories([])}
            className={`px-2.5 py-1 rounded-full text-[11px] font-mono whitespace-nowrap border transition-colors flex-shrink-0 ${
              selectedCategories.length === 0
                ? "bg-text-primary text-canvas border-text-primary font-medium"
                : "bg-surface-secondary/50 text-text-secondary border-border-subtle hover:border-border-strong hover:text-text-primary"
            }`}
          >
            All
          </button>
          {FILTER_OPTIONS.map((opt) => {
            const active = selectedCategories.includes(opt.key);
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => toggleCategory(opt.key)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-mono whitespace-nowrap border transition-colors flex-shrink-0 ${
                  active
                    ? "bg-text-primary text-canvas border-text-primary font-medium"
                    : "bg-surface-secondary/50 text-text-secondary border-border-subtle hover:border-border-strong hover:text-text-primary"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Results List */}
        <div className="max-h-[380px] overflow-y-auto divide-y divide-border-subtle">
          {loading && results.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs font-mono text-text-muted">
              Searching workspace...
            </div>
          ) : results.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs font-mono text-text-muted">
              No matching items found in {workspaceName || "this workspace"}.
            </div>
          ) : (
            results.map((item, idx) => {
              const meta = CATEGORY_META[item.category] || CATEGORY_META.project;
              const Icon = meta.icon;
              const isActive = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => navigateTo(item)}
                  className={`w-full px-4 py-2.5 text-left flex items-center justify-between gap-3 transition-colors ${
                    isActive ? "bg-surface-secondary" : "hover:bg-surface-hover"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {/* Left-side Category Pill */}
                    <span className="w-24 flex-shrink-0 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] border border-border-subtle bg-surface-primary text-[10px] font-mono uppercase tracking-wider text-text-secondary">
                      <Icon className="w-3 h-3 text-text-muted flex-shrink-0" />
                      <span className="truncate">{meta.label}</span>
                    </span>

                    <div className="min-w-0">
                      <div className="text-xs font-medium text-text-primary truncate">
                        {item.title}
                      </div>
                      {item.subtitle && (
                        <div className="text-[11px] font-mono text-text-muted truncate mt-0.5">
                          {item.subtitle}
                        </div>
                      )}
                    </div>
                  </div>

                  <ArrowRight
                    className={`w-3.5 h-3.5 flex-shrink-0 transition-opacity ${
                      isActive ? "text-text-primary opacity-100" : "text-text-muted opacity-40"
                    }`}
                  />
                </button>
              );
            })
          )}
        </div>

        {/* Footer Hints */}
        <div className="px-4 py-2 border-t border-border-subtle bg-surface-primary/60 flex items-center justify-between text-[10px] font-mono text-text-muted">
          <span>
            {results.length} result{results.length === 1 ? "" : "s"}
            {selectedCategories.length > 0
              ? ` · filtered by ${selectedCategories.join(", ")}`
              : ""}
          </span>
          <span>↑↓ navigate · ↵ open · esc close</span>
        </div>
      </div>
    </div>
  );
}
