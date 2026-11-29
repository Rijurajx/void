"use client";

import React, { useEffect, useState } from "react";
import { Braces, Check, Copy, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface ProjectJsonPayload {
  name: string;
  slug?: string;
  short_description?: string;
  purpose?: string;
  readme_markdown?: string;
  status?: "planned" | "active" | "paused" | "completed";
  priority?: "low" | "medium" | "high" | "urgent";
  start_date?: string;
  target_date?: string;
  github_links?: Array<{ label: string; url: string }>;
  deployment_links?: Array<{ label: string; url: string }>;
  docs_links?: Array<{ label: string; url: string }>;
  demo_video_url?: string;
  pitch_deck_url?: string;
  figma_url?: string;
  tech_stack_categories?: Array<{ name: string; tags: string[] }>;
}

export interface CompetitionJsonPayload {
  name: string;
  slug?: string;
  organizer?: string;
  short_description?: string;
  status?:
    | "discovered"
    | "registered"
    | "building"
    | "ready_for_submission"
    | "submitted"
    | "finalist"
    | "winner";
  format?: "online" | "offline" | "hybrid";
  location?: string;
  prize_pool?: string;
  official_website?: string;
  registration_url?: string;
  submission_url?: string;
  registration_deadline?: string;
  competition_start_at?: string;
  competition_end_at?: string;
  submission_deadline?: string;
  team_size_min?: number;
  team_size_max?: number;
  rules_summary?: string;
  judging_criteria?: string;
  tracks?: Array<{ name: string; description?: string; prize_details?: string }>;
  rounds?: Array<{ name: string; round_order?: number; deadline?: string; deliverables?: string }>;
}

export const PROJECT_SAMPLE_JSON: ProjectJsonPayload = {
  name: "VOID Operating System",
  short_description: "Monochromatic personal & team project, research, and hackathon OS.",
  purpose: "Eliminate context switching between Jira, Notion, and Google Docs for builders.",
  status: "active",
  priority: "high",
  start_date: "2026-11-01",
  target_date: "2026-12-20",
  github_links: [
    { label: "Monorepo", url: "https://github.com/org/void" },
    { label: "Backend Worker", url: "https://github.com/org/void-worker" },
  ],
  deployment_links: [
    { label: "Production App", url: "https://void.example.com" },
    { label: "API Docs", url: "https://api.void.example.com/docs" },
  ],
  docs_links: [
    { label: "Architecture Spec", url: "https://docs.void.example.com/arch" },
  ],
  demo_video_url: "https://youtu.be/example",
  pitch_deck_url: "https://slides.example.com/void",
  figma_url: "https://figma.com/file/example",
  tech_stack_categories: [
    { name: "Frontend", tags: ["Next.js 15", "React 19", "Tailwind CSS", "TypeScript"] },
    { name: "Backend", tags: ["FastAPI", "Python 3.12", "SQLAlchemy 2.0", "Asyncpg"] },
    { name: "Database & Infra", tags: ["PostgreSQL 16", "Supabase", "Vercel"] },
  ],
  readme_markdown:
    "# Architecture\n\n## Core Pillars\n- **CapBAC Isolation**: Zero implicit access for workspace members.\n- **Multi-page Research Docs**: Google Docs–style WYSIWYG with Markdown auto-parsing.\n\n## Setup\n```bash\npnpm install && pnpm dev\n```",
};

export const COMPETITION_SAMPLE_JSON: CompetitionJsonPayload = {
  name: "Global AI Agents Hackathon 2026",
  organizer: "Open Builders",
  short_description:
    "48-hour global hackathon focused on autonomous developer tools, multi-agent orchestration, and real-world productivity.",
  status: "registered",
  format: "hybrid",
  location: "San Francisco & Online",
  prize_pool: "$50,000 in cash & cloud credits",
  official_website: "https://hackathon.example.com",
  registration_url: "https://hackathon.example.com/register",
  submission_url: "https://devpost.com/software/example",
  registration_deadline: "2026-12-05T23:59:00Z",
  competition_start_at: "2026-12-10T17:00:00Z",
  competition_end_at: "2026-12-12T17:00:00Z",
  submission_deadline: "2026-12-12T16:00:00Z",
  team_size_min: 1,
  team_size_max: 4,
  rules_summary:
    "- All code must be written during the hackathon window.\n- Open-source libraries and public APIs are allowed.\n- Teams must submit a working demo video and public repo.",
  judging_criteria:
    "1. **Technical Execution (35%)**: Reliability, architecture, and depth.\n2. **Originality (25%)**: Novelty of the approach.\n3. **UX & Craft (20%)**: Cleanliness and usability.\n4. **Impact (20%)**: Real-world value.",
  tracks: [
    { name: "Developer Tooling & Agents", description: "Autonomous coding & workflow systems", prize_details: "$20,000" },
    { name: "Enterprise Knowledge OS", description: "Search, synthesis, and collaboration", prize_details: "$15,000" },
  ],
  rounds: [
    { name: "Team Registration & Idea Pitch", round_order: 1, deadline: "2026-12-05T23:59:00Z", deliverables: "1-page brief" },
    { name: "Final MVP & Demo Submission", round_order: 2, deadline: "2026-12-12T16:00:00Z", deliverables: "Repo URL, Live URL, 3-min video" },
  ],
};

function buildLlmPrompt(entityType: "project" | "competition"): string {
  const sample = entityType === "project" ? PROJECT_SAMPLE_JSON : COMPETITION_SAMPLE_JSON;
  const label = entityType === "project" ? "Project" : "Hackathon / Competition";
  return `You are a structured data extractor for VOID.
Extract all available details about the ${label} from the links/text I provide below.

STRICT OUTPUT RULES:
1. Return valid JSON inside a single JSON code block (\`\`\`json ... \`\`\`). Do not include explanations or additional text.
2. Include all relevant fields you can find; omit or set to null any optional field that is unknown.
3. For dates/datetimes: use "YYYY-MM-DD" for project start_date/target_date, and ISO-8601 UTC ("YYYY-MM-DDTHH:mm:ssZ") for hackathon deadlines (always set "submission_deadline" for the main event/hackathon deadline).
4. For multi-entry fields (github_links, deployment_links, docs_links, tech_stack_categories, tracks, rounds), include every relevant item as an array.
5. Markdown is supported in description, purpose, readme_markdown, rules_summary, and judging_criteria.

TARGET JSON FORMAT:
\`\`\`json
${JSON.stringify(sample, null, 2)}
\`\`\`

SOURCE LINKS / CONTEXT TO EXTRACT FROM:
<PASTE YOUR LINKS OR NOTES HERE>`;
}

function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  const blockMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  return blockMatch ? blockMatch[1].trim() : trimmed;
}

interface JsonPopulateModalProps<T> {
  open: boolean;
  entityType: "project" | "competition";
  mode: "create" | "populate";
  loading?: boolean;
  externalError?: string | null;
  onClose: () => void;
  onApply: (data: T) => Promise<void> | void;
}

export function JsonPopulateModal<T extends { name?: string }>({
  open,
  entityType,
  mode,
  loading = false,
  externalError = null,
  onClose,
  onApply,
}: JsonPopulateModalProps<T>) {
  const [entered, setEntered] = useState(false);
  const [rawJson, setRawJson] = useState("");
  const [parseError, setParseError] = useState<string | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  useEffect(() => {
    if (!open) {
      setEntered(false);
      return;
    }
    setParseError(null);
    const raf = requestAnimationFrame(() => setEntered(true));
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loading) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, loading, onClose]);

  if (!open) return null;

  const label = entityType === "project" ? "Project" : "Hackathon";
  const sample = entityType === "project" ? PROJECT_SAMPLE_JSON : COMPETITION_SAMPLE_JSON;

  const handleCopyPrompt = async () => {
    await navigator.clipboard.writeText(buildLlmPrompt(entityType));
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2500);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setParseError(null);
    const cleaned = stripJsonFences(rawJson);
    if (!cleaned) {
      setParseError("Paste a valid JSON payload first.");
      return;
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(cleaned);
    } catch (err: unknown) {
      setParseError(
        `Invalid JSON syntax: ${err instanceof Error ? err.message : "Could not parse JSON"}`
      );
      return;
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      setParseError("JSON root must be an object ({ ... }).");
      return;
    }
    const obj = parsed as T;
    if (mode === "create" && (!obj.name || typeof obj.name !== "string" || obj.name.trim().length < 2)) {
      setParseError(`"name" (at least 2 characters) is required to create a ${label.toLowerCase()}.`);
      return;
    }
    await onApply(obj);
  };

  const errorToShow = parseError || externalError;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 transition-opacity duration-200 ${
        entered ? "opacity-100" : "opacity-0"
      }`}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-md"
        onClick={() => {
          if (!loading) onClose();
        }}
      />

      <form
        onSubmit={handleSubmit}
        className={`relative z-10 w-full max-w-3xl max-h-[90vh] rounded-[14px] border border-border-primary bg-surface-primary shadow-2xl flex flex-col overflow-hidden transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          entered ? "scale-100 translate-y-0 opacity-100" : "scale-95 translate-y-2 opacity-0"
        }`}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-border-subtle flex items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-medium text-text-primary flex items-center gap-2">
              <Braces className="w-4 h-4 text-text-secondary" />
              <span>
                {mode === "create"
                  ? `Create ${label} from JSON`
                  : `Populate / Overwrite ${label} via JSON`}
              </span>
            </h2>
            <p className="text-[11px] text-text-muted mt-0.5">
              {mode === "create"
                ? `Copy the LLM prompt, paste your ${label.toLowerCase()} links into any LLM, and paste the generated JSON below to create and save.`
                : `Paste structured JSON below to populate all form fields for review. Nothing is saved until you click Save.`}
            </p>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="p-1 rounded-[6px] text-text-muted hover:text-text-primary hover:bg-surface-hover"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-3 overflow-y-auto flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-[8px] border border-border-subtle bg-surface-secondary/20">
            <div className="text-xs text-text-secondary flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-text-muted shrink-0" />
              <span>
                Need an LLM to format your links? Copy the prompt with schema &amp; instructions:
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => setRawJson(JSON.stringify(sample, null, 2))}
                className="text-[11px]"
              >
                Insert Sample
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={handleCopyPrompt}
                className={
                  copiedPrompt
                    ? "bg-semantic-success text-white hover:bg-semantic-success/90 border-0 gap-1.5 text-[11px]"
                    : "gap-1.5 text-[11px]"
                }
              >
                {copiedPrompt ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedPrompt ? "Prompt Copied!" : "Copy LLM Prompt"}</span>
              </Button>
            </div>
          </div>

          {errorToShow && (
            <div className="p-2.5 rounded-[6px] bg-semantic-danger/10 border border-semantic-danger/30 text-xs text-semantic-danger">
              {errorToShow}
            </div>
          )}

          <div>
            <label className="block text-[11px] font-mono uppercase tracking-wider text-text-muted mb-1.5">
              {label} JSON Payload
            </label>
            <textarea
              value={rawJson}
              onChange={(e) => setRawJson(e.target.value)}
              rows={15}
              spellCheck={false}
              placeholder={JSON.stringify(sample, null, 2)}
              className="w-full p-3.5 rounded-[8px] border border-border-primary bg-canvas font-mono text-xs text-text-primary placeholder:text-text-muted/40 focus:outline-none focus:border-border-strong resize-y leading-relaxed"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-border-subtle flex items-center justify-end gap-2 bg-surface-secondary/10">
          <Button type="button" size="sm" variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" size="sm" disabled={loading}>
            {loading
              ? "Saving..."
              : mode === "create"
              ? `Create & Save ${label}`
              : "Populate & Preview"}
          </Button>
        </div>
      </form>
    </div>
  );
}
