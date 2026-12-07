"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Cpu,
  KeyRound,
  Loader2,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  Layers,
} from "lucide-react";
import { ApiClient } from "@/lib/api";
import { useWorkspace } from "@/components/providers/workspace-provider";

interface ModelQuotaStats {
  model: string;
  requests_today: number;
  requests_month: number;
  requests_last_min: number;
  requests_30d: number;
  prompt_tokens_today: number;
  completion_tokens_today: number;
  total_tokens_today: number;
  total_tokens_month: number;
  total_tokens_30d: number;
  tokens_last_min: number;
  quota_hits_today: number;
  quota_hits_month: number;
  rpm_limit: number;
  rpd_limit: number;
  tpm_limit: number;
  monthly_rpd_budget: number;
  remaining_rpd: number;
  remaining_month: number;
  last_used_at?: string | null;
}

interface DailyBreakdownItem {
  date: string;
  requests: number;
  total_tokens: number;
  quota_hits: number;
}

interface UsageLogItem {
  id: string;
  user_id?: string | null;
  user_name?: string | null;
  user_email?: string | null;
  model: string;
  feature: string;
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  status_code: number;
  latency_ms: number;
  error_message?: string | null;
  created_at: string;
}

interface UserBreakdownItem {
  user_id: string;
  display_name: string;
  email?: string | null;
  requests: number;
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
}

interface WorkspaceMemberOption {
  user_id: string;
  display_name: string;
  email?: string | null;
}

interface ServiceBreakdownItem {
  service: string;
  label: string;
  requests: number;
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
}

interface AiUsageDashboard {
  key_configured: boolean;
  masked_key?: string | null;
  key_fingerprint: string;
  tier: "free" | "tier1";
  period: "today" | "date" | "month";
  selected_date: string;
  selected_month: string;
  days_in_month: number;
  summary: {
    requests_today: number;
    tokens_today: number;
    prompt_tokens_period: number;
    completion_tokens_period: number;
    quota_hits_today: number;
    requests_month: number;
    tokens_month: number;
    models_tracked: number;
  };
  models: ModelQuotaStats[];
  daily_breakdown: DailyBreakdownItem[];
  user_breakdown: UserBreakdownItem[];
  service_breakdown: ServiceBreakdownItem[];
  workspace_members: WorkspaceMemberOption[];
  logs: UsageLogItem[];
}

interface KeyProbeResult {
  valid: boolean;
  error?: string | null;
  accessible_models: string[];
}

const FEATURE_LABELS: Record<string, string> = {
  void_agent: "Void Agent",
  ingestion: "URL / Text Ingestion",
  discover_extract: "Discover HTML Extract",
  discover_search: "Discover Search",
};

function formatCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

export default function AiUsagePage() {
  const { activeWorkspace } = useWorkspace();
  const [tier, setTier] = useState<"free" | "tier1">("free");
  const [period, setPeriod] = useState<"today" | "date" | "month">("today");
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [selectedMonth, setSelectedMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [filterUserId, setFilterUserId] = useState<string>("all");
  const [featureFilter, setFeatureFilter] = useState<string>("all");
  const [modelFilter, setModelFilter] = useState<string>("all");
  const [logSort, setLogSort] = useState<"date_desc" | "date_asc" | "tokens_desc" | "tokens_asc">("date_desc");
  const [data, setData] = useState<AiUsageDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [probing, setProbing] = useState(false);
  const [probeResult, setProbeResult] = useState<KeyProbeResult | null>(null);

  const loadUsage = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    const params = new URLSearchParams({ tier, period, sort: logSort });
    if (period === "date" && selectedDate) params.set("date", selectedDate);
    if (period === "month" && selectedMonth) params.set("month", selectedMonth);
    if (activeWorkspace?.id) params.set("workspace_id", activeWorkspace.id);
    if (filterUserId !== "all") params.set("filter_user_id", filterUserId);
    if (featureFilter !== "all") params.set("feature", featureFilter);
    if (modelFilter !== "all") params.set("model", modelFilter);
    const res = await ApiClient.request<AiUsageDashboard>(`/ai/usage?${params.toString()}`);
    if (res.success && res.data) {
      setData(res.data);
    } else if (res.error) {
      setErrorMsg(res.error.message || "Failed to load AI usage telemetry.");
    }
    setLoading(false);
  }, [tier, period, selectedDate, selectedMonth, activeWorkspace?.id, filterUserId, featureFilter, modelFilter, logSort]);

  useEffect(() => {
    loadUsage();
  }, [loadUsage]);

  const handleProbeKey = async () => {
    setProbing(true);
    const res = await ApiClient.request<KeyProbeResult>("/ai/usage/probe", {
      method: "POST",
    });
    setProbing(false);
    if (res.success && res.data) {
      setProbeResult(res.data);
    }
  };

  const filteredLogs = data?.logs || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-border-subtle">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-text-primary flex items-center gap-2">
            <Activity className="w-5 h-5 text-text-secondary" />
            <span>AI Usage &amp; Quotas</span>
          </h1>
          <p className="text-xs text-text-secondary mt-1">
            Live Gemini token telemetry, per-model daily remaining estimates, and request logs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center p-0.5 rounded-[6px] border border-border-primary bg-surface-primary">
            <button
              type="button"
              onClick={() => setTier("free")}
              className={`px-2.5 py-1 rounded-[5px] text-[11px] font-mono transition-colors ${
                tier === "free"
                  ? "bg-surface-elevated text-text-primary border border-border-subtle"
                  : "text-text-muted hover:text-text-primary"
              }`}
            >
              Free Tier
            </button>
            <button
              type="button"
              onClick={() => setTier("tier1")}
              className={`px-2.5 py-1 rounded-[5px] text-[11px] font-mono transition-colors ${
                tier === "tier1"
                  ? "bg-surface-elevated text-text-primary border border-border-subtle"
                  : "text-text-muted hover:text-text-primary"
              }`}
            >
              Tier 1 (Paid)
            </button>
          </div>

          <button
            type="button"
            onClick={handleProbeKey}
            disabled={probing}
            className="px-3 py-1.5 rounded-[6px] border border-border-primary bg-surface-secondary hover:border-border-strong text-xs font-medium text-text-primary flex items-center gap-1.5 disabled:opacity-50"
          >
            {probing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <ShieldCheck className="w-3.5 h-3.5" />
            )}
            <span>Verify Key &amp; Models</span>
          </button>

          <button
            type="button"
            onClick={loadUsage}
            disabled={loading}
            className="px-3 py-1.5 rounded-[6px] bg-white text-[#080809] hover:bg-zinc-200 text-xs font-medium flex items-center gap-1.5 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Error Banner */}
      {errorMsg && (
        <div className="px-3.5 py-2.5 rounded-[8px] border border-semantic-danger/40 bg-semantic-danger/10 text-xs text-semantic-danger flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Key Status + Note */}
      {data && (
        <div className="rounded-[10px] border border-border-primary bg-surface-primary p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <KeyRound className="w-4 h-4 text-text-secondary mt-0.5 flex-shrink-0" />
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 text-xs font-medium text-text-primary">
                <span>Configured Key:</span>
                {data.key_configured ? (
                  <span className="font-mono px-2 py-0.5 rounded bg-surface-secondary border border-border-subtle text-text-primary">
                    {data.masked_key}
                  </span>
                ) : (
                  <span className="font-mono text-semantic-danger">Not configured in .env</span>
                )}
                <span className="text-[10px] font-mono text-text-muted">
                  id:{data.key_fingerprint}
                </span>
              </div>
              <p className="text-[11px] text-text-muted">
                Google&apos;s Gemini API does not expose an external billing balance endpoint; remaining RPD/RPM is calculated from VOID&apos;s tracked calls and Gemini <code className="text-text-secondary">usageMetadata</code> against {tier === "free" ? "Free Tier" : "Tier 1"} limits.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Probe Result */}
      {probeResult && (
        <div
          className={`rounded-[10px] border p-4 space-y-2 ${
            probeResult.valid
              ? "border-border-strong bg-surface-primary"
              : "border-semantic-danger/40 bg-semantic-danger/10"
          }`}
        >
          <div className="flex items-center gap-2 text-xs font-medium">
            {probeResult.valid ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-semantic-success" />
                <span className="text-text-primary">
                  API Key Verified — {probeResult.accessible_models.length} Gemini models accessible
                </span>
              </>
            ) : (
              <>
                <AlertTriangle className="w-4 h-4 text-semantic-danger" />
                <span className="text-semantic-danger">{probeResult.error}</span>
              </>
            )}
          </div>
          {probeResult.accessible_models.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {probeResult.accessible_models.map((m) => (
                <span
                  key={m}
                  className="text-[10px] font-mono px-2 py-0.5 rounded border border-border-subtle bg-surface-secondary text-text-secondary"
                >
                  {m}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Period Selector: Today / Specific Date / Month */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-border-primary bg-surface-primary px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <Calendar className="w-4 h-4 text-text-muted" />
          <span className="text-[11px] font-mono uppercase tracking-wider text-text-muted mr-1">
            Period:
          </span>
          {(
            [
              { id: "today", label: "Today (UTC)" },
              { id: "date", label: "By Date" },
              { id: "month", label: "By Month" },
            ] as const
          ).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriod(p.id)}
              className={`px-2.5 py-1 rounded-[5px] text-xs font-medium border transition-colors ${
                period === p.id
                  ? "bg-white text-[#080809] border-white"
                  : "border-border-primary bg-surface-secondary text-text-secondary hover:text-text-primary"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {period === "date" && (
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-2.5 py-1 rounded-[6px] bg-surface-secondary border border-border-primary text-xs font-mono text-text-primary focus:outline-none focus:border-border-strong"
            />
          )}
          {period === "month" && (
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-2.5 py-1 rounded-[6px] bg-surface-secondary border border-border-primary text-xs font-mono text-text-primary focus:outline-none focus:border-border-strong"
            />
          )}
          {data && (
            <span className="text-[11px] font-mono text-text-muted">
              {period === "month"
                ? `${data.selected_month} (${data.days_in_month}d)`
                : data.selected_date}
            </span>
          )}
        </div>
      </div>

      {/* Summary KPIs */}
      {data && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-4 rounded-[10px] border border-border-primary bg-surface-primary space-y-1">
            <div className="text-[10px] font-mono uppercase tracking-wider text-text-muted">
              {period === "month" ? "Requests (Month)" : period === "date" ? `Requests (${data.selected_date})` : "Requests Today (UTC)"}
            </div>
            <div className="text-2xl font-semibold text-text-primary font-mono">
              {data.summary.requests_today}
            </div>
          </div>
          <div className="p-4 rounded-[10px] border border-border-primary bg-surface-primary space-y-1">
            <div className="text-[10px] font-mono uppercase tracking-wider text-text-muted">
              {period === "month" ? "Tokens (Month)" : "Tokens (Selected Day)"}
            </div>
            <div className="text-2xl font-semibold text-text-primary font-mono">
              {formatCompact(data.summary.tokens_today)}
            </div>
          </div>
          <div className="p-4 rounded-[10px] border border-border-primary bg-surface-primary space-y-1">
            <div className="text-[10px] font-mono uppercase tracking-wider text-text-muted">
              Month Total ({data.selected_month})
            </div>
            <div className="text-lg font-semibold text-text-primary font-mono">
              {data.summary.requests_month} req · {formatCompact(data.summary.tokens_month)}
            </div>
          </div>
          <div className="p-4 rounded-[10px] border border-border-primary bg-surface-primary space-y-1">
            <div className="text-[10px] font-mono uppercase tracking-wider text-text-muted">
              Quota Hits (429)
            </div>
            <div
              className={`text-2xl font-semibold font-mono ${
                data.summary.quota_hits_today > 0 ? "text-semantic-danger" : "text-text-primary"
              }`}
            >
              {data.summary.quota_hits_today}
            </div>
          </div>
        </div>
      )}

      {/* Per-Model Quota & Remaining Breakdown */}
      {data && (
        <section className="space-y-3">
          <h2 className="text-sm font-medium text-text-primary flex items-center gap-2">
            <Cpu className="w-4 h-4 text-text-secondary" />
            <span>Per-Model Daily &amp; Monthly Quota</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.models.map((m) => {
              const isMonthView = period === "month";
              const used = isMonthView ? m.requests_month : m.requests_today;
              const limit = isMonthView ? m.monthly_rpd_budget : m.rpd_limit;
              const remaining = isMonthView ? m.remaining_month : m.remaining_rpd;
              const pct = Math.min(100, Math.round((used / Math.max(1, limit)) * 100));
              const isHigh = pct >= 85 || (isMonthView ? m.quota_hits_month : m.quota_hits_today) > 0;
              return (
                <div
                  key={m.model}
                  className="p-4 rounded-[10px] border border-border-primary bg-surface-primary space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-mono text-xs font-medium text-text-primary truncate">
                      {m.model}
                    </div>
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                        isHigh
                          ? "bg-semantic-danger/15 text-semantic-danger border-semantic-danger/30"
                          : "bg-semantic-success/15 text-semantic-success border-semantic-success/30"
                      }`}
                    >
                      {remaining.toLocaleString()} req left {isMonthView ? "this month" : "that day"}
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] font-mono text-text-muted">
                      <span>
                        {used.toLocaleString()} / {limit.toLocaleString()} {isMonthView ? "Monthly Budget" : "RPD"} ({pct}%)
                      </span>
                      <span>
                        {m.requests_last_min} / {m.rpm_limit} RPM
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-surface-secondary overflow-hidden border border-border-subtle">
                      <div
                        className={`h-full transition-all ${
                          isHigh ? "bg-semantic-danger" : "bg-white"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1 border-t border-border-subtle text-[11px] font-mono">
                    <div>
                      <div className="text-text-muted text-[10px]">Day Tokens</div>
                      <div className="text-text-primary">{formatCompact(m.total_tokens_today)}</div>
                    </div>
                    <div>
                      <div className="text-text-muted text-[10px]">Month Requests</div>
                      <div className="text-text-primary">{m.requests_month.toLocaleString()}</div>
                    </div>
                    <div>
                      <div className="text-text-muted text-[10px]">Month Tokens</div>
                      <div className="text-text-primary">{formatCompact(m.total_tokens_month)}</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Daily Breakdown for Selected Month */}
      {data && data.daily_breakdown.length > 0 && (
        <section className="space-y-2.5">
          <h2 className="text-sm font-medium text-text-primary">
            Daily Breakdown ({data.selected_month}) — click a date to inspect
          </h2>
          <div className="flex flex-wrap gap-2">
            {data.daily_breakdown.map((d) => {
              const active = period === "date" && selectedDate === d.date;
              return (
                <button
                  key={d.date}
                  type="button"
                  onClick={() => {
                    setSelectedDate(d.date);
                    setPeriod("date");
                  }}
                  className={`px-3 py-2 rounded-[8px] border text-left font-mono text-[11px] transition-colors ${
                    active
                      ? "border-white bg-surface-elevated text-white"
                      : "border-border-primary bg-surface-primary text-text-secondary hover:border-border-strong hover:text-text-primary"
                  }`}
                >
                  <div className="text-text-primary font-medium">{d.date}</div>
                  <div className="text-[10px] text-text-muted">
                    {d.requests} req · {formatCompact(d.total_tokens)} tok
                    {d.quota_hits > 0 ? ` · ${d.quota_hits} 429` : ""}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Service Consumption Breakdown */}
      {data && data.service_breakdown.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-medium text-text-primary flex items-center gap-2">
              <Layers className="w-4 h-4 text-text-secondary" />
              <span>Service Consumption Breakdown</span>
            </h2>
            {featureFilter !== "all" && (
              <button
                type="button"
                onClick={() => setFeatureFilter("all")}
                className="text-[11px] font-mono text-text-secondary hover:text-text-primary underline underline-offset-2"
              >
                Show all services
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {data.service_breakdown.map((s) => {
              const active = featureFilter === s.service;
              const totalAll = data.service_breakdown.reduce((acc, cur) => acc + cur.total_tokens, 0);
              const sharePct = totalAll > 0 ? Math.round((s.total_tokens / totalAll) * 100) : 0;
              return (
                <button
                  key={s.service}
                  type="button"
                  onClick={() => setFeatureFilter(active ? "all" : s.service)}
                  className={`p-3 rounded-[8px] border text-left transition-colors space-y-1.5 ${
                    active
                      ? "border-white bg-surface-elevated"
                      : "border-border-primary bg-surface-primary hover:border-border-strong"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-text-primary truncate">{s.label}</span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-surface-secondary border border-border-subtle text-text-primary">
                      {formatCompact(s.total_tokens)} tok ({sharePct}%)
                    </span>
                  </div>
                  <div className="h-1 w-full rounded-full bg-surface-secondary overflow-hidden">
                    <div className="h-full bg-white" style={{ width: `${sharePct}%` }} />
                  </div>
                  <div className="text-[10px] font-mono text-text-secondary">
                    {s.requests} req · {formatCompact(s.prompt_tokens)} in / {formatCompact(s.completion_tokens)} out
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Workspace User Breakdown */}
      {data && data.user_breakdown.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-medium text-text-primary flex items-center gap-2">
              <Users className="w-4 h-4 text-text-secondary" />
              <span>Workspace Member Consumption</span>
            </h2>
            {filterUserId !== "all" && (
              <button
                type="button"
                onClick={() => setFilterUserId("all")}
                className="text-[11px] font-mono text-text-secondary hover:text-text-primary underline underline-offset-2"
              >
                Show all members
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {data.user_breakdown.map((u) => {
              const active = filterUserId === u.user_id;
              return (
                <button
                  key={u.user_id}
                  type="button"
                  onClick={() => setFilterUserId(active ? "all" : u.user_id)}
                  className={`p-3 rounded-[8px] border text-left transition-colors ${
                    active
                      ? "border-white bg-surface-elevated"
                      : "border-border-primary bg-surface-primary hover:border-border-strong"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-text-primary truncate">
                      {u.display_name}
                    </span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-surface-secondary border border-border-subtle text-text-primary">
                      {formatCompact(u.total_tokens)} tok
                    </span>
                  </div>
                  <div className="text-[10px] font-mono text-text-muted truncate mt-0.5">
                    {u.email || u.user_id}
                  </div>
                  <div className="text-[10px] font-mono text-text-secondary mt-1.5">
                    {u.requests} req · {formatCompact(u.prompt_tokens)} in / {formatCompact(u.completion_tokens)} out
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Usage Logs Table */}
      <section className="space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-medium text-text-primary">Recent Gemini API Logs</h2>
            {(filterUserId !== "all" || featureFilter !== "all" || modelFilter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setFilterUserId("all");
                  setFeatureFilter("all");
                  setModelFilter("all");
                }}
                className="text-[11px] font-mono text-text-muted hover:text-text-primary underline underline-offset-2"
              >
                Clear filters
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {data && data.workspace_members.length > 0 && (
              <select
                value={filterUserId}
                onChange={(e) => setFilterUserId(e.target.value)}
                aria-label="Filter logs by workspace member"
                className="px-2.5 py-1.5 rounded-[6px] bg-surface-primary border border-border-primary text-xs text-text-secondary focus:outline-none"
              >
                <option value="all">All Workspace Members</option>
                {data.workspace_members.map((m) => (
                  <option key={m.user_id} value={m.user_id}>
                    {m.display_name} {m.email ? `(${m.email})` : ""}
                  </option>
                ))}
              </select>
            )}
            <select
              value={featureFilter}
              onChange={(e) => setFeatureFilter(e.target.value)}
              aria-label="Filter logs by service"
              className="px-2.5 py-1.5 rounded-[6px] bg-surface-primary border border-border-primary text-xs text-text-secondary focus:outline-none"
            >
              <option value="all">All Services</option>
              <option value="void_agent">Void Agent</option>
              <option value="discover">Discover (All)</option>
              <option value="discover_extract">Discover HTML Extract</option>
              <option value="discover_search">Discover Search</option>
              <option value="ingestion">URL / Text Ingestion</option>
            </select>
            {data && (
              <select
                value={modelFilter}
                onChange={(e) => setModelFilter(e.target.value)}
                aria-label="Filter logs by Gemini model"
                className="px-2.5 py-1.5 rounded-[6px] bg-surface-primary border border-border-primary text-xs font-mono text-text-secondary focus:outline-none"
              >
                <option value="all">All Models</option>
                {data.models.map((m) => (
                  <option key={m.model} value={m.model}>
                    {m.model}
                  </option>
                ))}
              </select>
            )}
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-[6px] bg-surface-primary border border-border-primary">
              <SlidersHorizontal className="w-3.5 h-3.5 text-text-muted" />
              <select
                value={logSort}
                onChange={(e) =>
                  setLogSort(
                    e.target.value as "date_desc" | "date_asc" | "tokens_desc" | "tokens_asc"
                  )
                }
                aria-label="Sort usage logs"
                className="bg-transparent text-xs text-text-primary focus:outline-none"
              >
                <option value="date_desc">Date: Newest → Oldest</option>
                <option value="date_asc">Date: Oldest → Newest</option>
                <option value="tokens_desc">Tokens: Most → Least</option>
                <option value="tokens_asc">Tokens: Least → Most</option>
              </select>
            </div>
          </div>
        </div>

        <div className="rounded-[10px] border border-border-primary bg-surface-primary overflow-x-auto">
          {loading ? (
            <div className="py-12 flex items-center justify-center gap-2 text-xs font-mono text-text-muted">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Loading usage telemetry...</span>
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="py-12 text-center text-xs font-mono text-text-muted">
              No Gemini API calls logged yet for this filter. Use Void Agent, URL Ingestion, or Discover Sync to see live telemetry.
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border-subtle text-[10px] font-mono uppercase tracking-wider text-text-muted">
                  <th className="py-2.5 px-3">Time</th>
                  <th className="py-2.5 px-3">User</th>
                  <th className="py-2.5 px-3">Model</th>
                  <th className="py-2.5 px-3">Feature</th>
                  <th className="py-2.5 px-3 text-right">Prompt</th>
                  <th className="py-2.5 px-3 text-right">Output</th>
                  <th className="py-2.5 px-3 text-right">Total</th>
                  <th className="py-2.5 px-3 text-right">Latency</th>
                  <th className="py-2.5 px-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle font-mono text-[11px]">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-surface-secondary/40">
                    <td className="py-2 px-3 text-text-muted whitespace-nowrap">
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                    <td className="py-2 px-3 text-text-secondary whitespace-nowrap">
                      {log.user_name || "User"}
                    </td>
                    <td className="py-2 px-3 text-text-primary whitespace-nowrap">{log.model}</td>
                    <td className="py-2 px-3 text-text-secondary whitespace-nowrap">
                      {FEATURE_LABELS[log.feature] || log.feature}
                    </td>
                    <td className="py-2 px-3 text-right text-text-secondary">
                      {log.prompt_tokens.toLocaleString()}
                    </td>
                    <td className="py-2 px-3 text-right text-text-secondary">
                      {log.completion_tokens.toLocaleString()}
                    </td>
                    <td className="py-2 px-3 text-right text-text-primary font-medium">
                      {log.total_tokens.toLocaleString()}
                    </td>
                    <td className="py-2 px-3 text-right text-text-muted">{log.latency_ms}ms</td>
                    <td className="py-2 px-3 text-right">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] ${
                          log.status_code === 200
                            ? "bg-semantic-success/15 text-semantic-success"
                            : "bg-semantic-danger/15 text-semantic-danger"
                        }`}
                      >
                        {log.status_code}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}
