"use client";

import React from "react";
import {
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Flag,
  FolderGit2,
  Globe,
  Layers,
  Link2,
  MapPin,
  Palette,
  Presentation,
  Trophy,
  Users,
  Video,
} from "lucide-react";
import { MarkdownViewer } from "@/components/ui/markdown-editor";
import { getDeadlineUrgency } from "@/lib/deadlines";

export interface NamedLink {
  label: string;
  url: string;
}

export interface TechStackCategory {
  name: string;
  tags: string[];
}

export interface ProjectBriefData {
  name: string;
  short_description?: string | null;
  purpose?: string | null;
  readme_markdown?: string | null;
  status: string;
  priority: string;
  start_date?: string | null;
  target_date?: string | null;
  github_url?: string | null;
  deployment_url?: string | null;
  demo_video_url?: string | null;
  docs_url?: string | null;
  pitch_deck_url?: string | null;
  figma_url?: string | null;
  tech_stack?: string | null;
  custom_field_values?: Record<string, unknown>;
  tasks_summary?: { total: number; completed: number } | null;
}

export interface HackathonBriefData {
  name: string;
  organizer?: string | null;
  short_description?: string | null;
  official_website?: string | null;
  registration_url?: string | null;
  submission_url?: string | null;
  status: string;
  format: string;
  location?: string | null;
  prize_pool?: string | null;
  rules_summary?: string | null;
  judging_criteria?: string | null;
  team_size_min?: number;
  team_size_max?: number;
  registration_deadline?: string | null;
  competition_start_at?: string | null;
  competition_end_at?: string | null;
  submission_deadline?: string | null;
  custom_field_values?: Record<string, unknown>;
  tracks?: Array<{
    id: string;
    name: string;
    description?: string | null;
    prize_details?: string | null;
  }>;
  rounds?: Array<{
    id: string;
    name: string;
    round_order: number;
    status: string;
    deadline?: string | null;
    deliverables?: string | null;
  }>;
}

export function extractLinkList(
  cfv: Record<string, unknown> | undefined,
  key: string,
  fallbackUrl?: string | null,
  defaultLabel = "Primary"
): NamedLink[] {
  const raw = cfv?.[key];
  if (Array.isArray(raw)) {
    return raw
      .filter((item): item is { label?: unknown; url?: unknown } => Boolean(item && typeof item === "object"))
      .map((item) => ({
        label: typeof item.label === "string" ? item.label : "",
        url: typeof item.url === "string" ? item.url : "",
      }))
      .filter((item) => item.url.trim().length > 0);
  }
  return fallbackUrl ? [{ label: defaultLabel, url: fallbackUrl }] : [];
}

export function extractTechCategories(
  cfv: Record<string, unknown> | undefined,
  fallbackStack?: string | null
): TechStackCategory[] {
  const raw = cfv?.tech_stack_categories;
  if (Array.isArray(raw)) {
    return raw
      .filter((item): item is { name?: unknown; tags?: unknown } => Boolean(item && typeof item === "object"))
      .map((item) => ({
        name: typeof item.name === "string" ? item.name : "",
        tags: Array.isArray(item.tags)
          ? item.tags.filter((t): t is string => typeof t === "string" && t.trim().length > 0)
          : [],
      }))
      .filter((cat) => cat.name.trim().length > 0);
  }
  if (fallbackStack && fallbackStack.trim()) {
    const tags = fallbackStack.split(",").map((s) => s.trim()).filter(Boolean);
    if (tags.length > 0) return [{ name: "Stack", tags }];
  }
  return [];
}

export function ProjectBriefView({ project }: { project: ProjectBriefData }) {
  const githubLinks = extractLinkList(project.custom_field_values, "github_links", project.github_url, "GitHub");
  const deploymentLinks = extractLinkList(
    project.custom_field_values,
    "deployment_links",
    project.deployment_url,
    "Live Deployment"
  );
  const docsLinks = extractLinkList(project.custom_field_values, "docs_links", project.docs_url, "Docs");
  const importantLinks = extractLinkList(project.custom_field_values, "important_links", undefined, "Link");
  const techCats = extractTechCategories(project.custom_field_values, project.tech_stack);

  const hasLinks =
    githubLinks.length > 0 ||
    deploymentLinks.length > 0 ||
    docsLinks.length > 0 ||
    importantLinks.length > 0 ||
    Boolean(project.demo_video_url) ||
    Boolean(project.pitch_deck_url) ||
    Boolean(project.figma_url);

  return (
    <div className="space-y-5">
      {/* Meta Badges */}
      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
        <span className="px-2.5 py-1 rounded-[6px] border border-border-primary bg-surface-secondary/50 text-text-primary capitalize">
          Status: {project.status}
        </span>
        <span className="px-2.5 py-1 rounded-[6px] border border-border-primary bg-surface-secondary/50 text-text-secondary capitalize">
          Priority: {project.priority}
        </span>
        {(project.start_date || project.target_date) && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] border border-border-subtle bg-surface-secondary/20 text-text-muted">
            <Calendar className="w-3 h-3" />
            <span>
              {project.start_date || "—"} → {project.target_date || "—"}
            </span>
          </span>
        )}
        {project.tasks_summary && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] border border-border-subtle bg-surface-secondary/20 text-text-secondary">
            <CheckCircle2 className="w-3 h-3 text-semantic-success" />
            <span>
              {project.tasks_summary.completed}/{project.tasks_summary.total} tasks done
            </span>
          </span>
        )}
      </div>

      {/* Summary & Purpose */}
      {(project.short_description || project.purpose) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {project.short_description && (
            <div className="p-4 rounded-[10px] border border-border-subtle bg-surface-secondary/20 space-y-2">
              <div className="text-[10px] font-mono uppercase tracking-wider text-text-muted">
                Summary &amp; Description
              </div>
              <MarkdownViewer content={project.short_description} />
            </div>
          )}
          {project.purpose && (
            <div className="p-4 rounded-[10px] border border-border-subtle bg-surface-secondary/20 space-y-2">
              <div className="text-[10px] font-mono uppercase tracking-wider text-text-muted">
                Purpose &amp; Problem Statement
              </div>
              <MarkdownViewer content={project.purpose} />
            </div>
          )}
        </div>
      )}

      {/* Links & Resources */}
      {hasLinks && (
        <div className="p-4 rounded-[10px] border border-border-subtle bg-surface-secondary/20 space-y-2.5">
          <div className="text-[10px] font-mono uppercase tracking-wider text-text-muted">
            Links &amp; Resources
          </div>
          <div className="flex flex-wrap gap-2">
            {githubLinks.map((item, idx) => (
              <a
                key={`gh-${idx}`}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[6px] border border-border-primary bg-surface-primary hover:bg-surface-hover text-xs text-text-primary transition-colors"
              >
                <FolderGit2 className="w-3.5 h-3.5 text-text-muted" />
                <span>{item.label || "GitHub"}</span>
                <ExternalLink className="w-3 h-3 text-text-muted" />
              </a>
            ))}
            {deploymentLinks.map((item, idx) => (
              <a
                key={`dep-${idx}`}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[6px] border border-border-primary bg-surface-primary hover:bg-surface-hover text-xs text-text-primary transition-colors"
              >
                <Globe className="w-3.5 h-3.5 text-text-muted" />
                <span>{item.label || "Live Deployment"}</span>
                <ExternalLink className="w-3 h-3 text-text-muted" />
              </a>
            ))}
            {docsLinks.map((item, idx) => (
              <a
                key={`doc-${idx}`}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[6px] border border-border-primary bg-surface-primary hover:bg-surface-hover text-xs text-text-primary transition-colors"
              >
                <FileText className="w-3.5 h-3.5 text-text-muted" />
                <span>{item.label || "Docs"}</span>
                <ExternalLink className="w-3 h-3 text-text-muted" />
              </a>
            ))}
            {importantLinks.map((item, idx) => (
              <a
                key={`imp-${idx}`}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[6px] border border-border-primary bg-surface-primary hover:bg-surface-hover text-xs text-text-primary transition-colors"
              >
                <Link2 className="w-3.5 h-3.5 text-text-muted" />
                <span>{item.label || "Important Link"}</span>
                <ExternalLink className="w-3 h-3 text-text-muted" />
              </a>
            ))}
            {project.demo_video_url && (
              <a
                href={project.demo_video_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[6px] border border-border-primary bg-surface-primary hover:bg-surface-hover text-xs text-text-primary transition-colors"
              >
                <Video className="w-3.5 h-3.5 text-text-muted" />
                <span>Demo Video</span>
                <ExternalLink className="w-3 h-3 text-text-muted" />
              </a>
            )}
            {project.pitch_deck_url && (
              <a
                href={project.pitch_deck_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[6px] border border-border-primary bg-surface-primary hover:bg-surface-hover text-xs text-text-primary transition-colors"
              >
                <Presentation className="w-3.5 h-3.5 text-text-muted" />
                <span>Pitch Deck</span>
                <ExternalLink className="w-3 h-3 text-text-muted" />
              </a>
            )}
            {project.figma_url && (
              <a
                href={project.figma_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[6px] border border-border-primary bg-surface-primary hover:bg-surface-hover text-xs text-text-primary transition-colors"
              >
                <Palette className="w-3.5 h-3.5 text-text-muted" />
                <span>Figma</span>
                <ExternalLink className="w-3 h-3 text-text-muted" />
              </a>
            )}
          </div>
        </div>
      )}

      {/* Categorized Tech Stack */}
      {techCats.length > 0 && (
        <div className="p-4 rounded-[10px] border border-border-subtle bg-surface-secondary/20 space-y-2.5">
          <div className="text-[10px] font-mono uppercase tracking-wider text-text-muted">
            Tech Stack
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {techCats.map((cat, idx) => (
              <div
                key={idx}
                className="p-3 rounded-[8px] border border-border-primary bg-surface-primary space-y-2"
              >
                <div className="text-[11px] font-mono uppercase tracking-wider text-text-muted">
                  {cat.name}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {cat.tags.map((tag, tIdx) => (
                    <span
                      key={tIdx}
                      className="px-2 py-0.5 rounded-[5px] border border-border-subtle bg-surface-secondary text-[11px] font-mono text-text-primary"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Technical Documentation & README */}
      {project.readme_markdown && (
        <div className="p-5 rounded-[10px] border border-border-subtle bg-surface-secondary/20 space-y-2.5">
          <div className="text-[10px] font-mono uppercase tracking-wider text-text-muted">
            Technical Documentation &amp; README
          </div>
          <MarkdownViewer content={project.readme_markdown} />
        </div>
      )}
    </div>
  );
}

export function HackathonBriefView({ comp }: { comp: HackathonBriefData }) {
  const urgency = comp.submission_deadline ? getDeadlineUrgency(comp.submission_deadline, comp.status) : null;
  const importantLinks = extractLinkList(comp.custom_field_values, "important_links", undefined, "Link");

  return (
    <div className="space-y-5">
      {/* Meta Badges */}
      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
        <span className="px-2.5 py-1 rounded-[6px] border border-border-primary bg-surface-secondary/50 text-text-primary capitalize">
          Stage: {comp.status.replace(/_/g, " ")}
        </span>
        <span className="px-2.5 py-1 rounded-[6px] border border-border-primary bg-surface-secondary/50 text-text-secondary capitalize">
          Format: {comp.format}
        </span>
        {comp.prize_pool && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] border border-border-subtle bg-surface-secondary/20 text-text-primary">
            <Trophy className="w-3 h-3 text-text-muted" />
            <span>{comp.prize_pool}</span>
          </span>
        )}
        {comp.location && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] border border-border-subtle bg-surface-secondary/20 text-text-secondary">
            <MapPin className="w-3 h-3 text-text-muted" />
            <span>{comp.location}</span>
          </span>
        )}
        {(comp.team_size_min || comp.team_size_max) && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] border border-border-subtle bg-surface-secondary/20 text-text-muted">
            <Users className="w-3 h-3" />
            <span>
              Team {comp.team_size_min || 1}–{comp.team_size_max || 4}
            </span>
          </span>
        )}
        {urgency && (
          <span
            style={urgency.pillStyle}
            className={`px-2.5 py-1 rounded-full inline-flex items-center gap-1 ${urgency.pillClassName}`}
          >
            <Clock className="w-3 h-3" />
            <span>{urgency.label}</span>
          </span>
        )}
      </div>

      {/* Links & Key Dates */}
      {(comp.official_website ||
        comp.registration_url ||
        comp.submission_url ||
        importantLinks.length > 0 ||
        comp.submission_deadline ||
        comp.registration_deadline) && (
        <div className="p-4 rounded-[10px] border border-border-subtle bg-surface-secondary/20 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {comp.official_website && (
              <a
                href={comp.official_website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[6px] border border-border-primary bg-surface-primary hover:bg-surface-hover text-xs text-text-primary"
              >
                <Globe className="w-3.5 h-3.5 text-text-muted" />
                <span>Official Website</span>
                <ExternalLink className="w-3 h-3 text-text-muted" />
              </a>
            )}
            {comp.registration_url && (
              <a
                href={comp.registration_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[6px] border border-border-primary bg-surface-primary hover:bg-surface-hover text-xs text-text-primary"
              >
                <ExternalLink className="w-3.5 h-3.5 text-text-muted" />
                <span>Registration</span>
              </a>
            )}
            {comp.submission_url && (
              <a
                href={comp.submission_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[6px] border border-border-primary bg-surface-primary hover:bg-surface-hover text-xs text-text-primary"
              >
                <ExternalLink className="w-3.5 h-3.5 text-text-muted" />
                <span>Submission Portal</span>
              </a>
            )}
            {importantLinks.map((item, idx) => (
              <a
                key={`imp-${idx}`}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[6px] border border-border-primary bg-surface-primary hover:bg-surface-hover text-xs text-text-primary"
              >
                <Link2 className="w-3.5 h-3.5 text-text-muted" />
                <span>{item.label || "Important Link"}</span>
                <ExternalLink className="w-3 h-3 text-text-muted" />
              </a>
            ))}
          </div>
          {comp.submission_deadline && (
            <div className="text-[11px] font-mono text-text-muted">
              Submission Deadline:{" "}
              <span className="text-text-primary">
                {new Date(comp.submission_deadline).toLocaleString()}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Markdown Description / Rules / Judging */}
      {comp.short_description && (
        <div className="p-4 rounded-[10px] border border-border-subtle bg-surface-secondary/20 space-y-2">
          <div className="text-[10px] font-mono uppercase tracking-wider text-text-muted">
            Overview
          </div>
          <MarkdownViewer content={comp.short_description} />
        </div>
      )}

      {(comp.rules_summary || comp.judging_criteria) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {comp.rules_summary && (
            <div className="p-4 rounded-[10px] border border-border-subtle bg-surface-secondary/20 space-y-2">
              <div className="text-[10px] font-mono uppercase tracking-wider text-text-muted">
                Rules Summary
              </div>
              <MarkdownViewer content={comp.rules_summary} />
            </div>
          )}
          {comp.judging_criteria && (
            <div className="p-4 rounded-[10px] border border-border-subtle bg-surface-secondary/20 space-y-2">
              <div className="text-[10px] font-mono uppercase tracking-wider text-text-muted">
                Judging Criteria
              </div>
              <MarkdownViewer content={comp.judging_criteria} />
            </div>
          )}
        </div>
      )}

      {/* Tracks & Rounds */}
      {((comp.tracks && comp.tracks.length > 0) || (comp.rounds && comp.rounds.length > 0)) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {comp.tracks && comp.tracks.length > 0 && (
            <div className="p-4 rounded-[10px] border border-border-subtle bg-surface-secondary/20 space-y-2.5">
              <div className="text-[10px] font-mono uppercase tracking-wider text-text-muted flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" />
                <span>Tracks ({comp.tracks.length})</span>
              </div>
              <div className="space-y-2">
                {comp.tracks.map((t) => (
                  <div key={t.id} className="p-3 rounded-[8px] border border-border-primary bg-surface-primary">
                    <div className="flex items-center justify-between gap-2 text-xs font-medium text-text-primary">
                      <span>{t.name}</span>
                      {t.prize_details && (
                        <span className="font-mono text-[11px] text-text-muted">{t.prize_details}</span>
                      )}
                    </div>
                    {t.description && (
                      <p className="text-xs text-text-secondary mt-1">{t.description}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {comp.rounds && comp.rounds.length > 0 && (
            <div className="p-4 rounded-[10px] border border-border-subtle bg-surface-secondary/20 space-y-2.5">
              <div className="text-[10px] font-mono uppercase tracking-wider text-text-muted flex items-center gap-1.5">
                <Flag className="w-3.5 h-3.5" />
                <span>Rounds &amp; Milestones ({comp.rounds.length})</span>
              </div>
              <div className="space-y-2">
                {comp.rounds.map((r) => (
                  <div key={r.id} className="p-3 rounded-[8px] border border-border-primary bg-surface-primary">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-text-primary">
                        #{r.round_order} · {r.name}
                      </span>
                      <span className="font-mono text-[11px] capitalize text-text-muted">
                        {r.status}
                      </span>
                    </div>
                    {r.deadline && (
                      <div className="text-[11px] font-mono text-text-muted mt-1">
                        Deadline: {new Date(r.deadline).toLocaleString()}
                      </div>
                    )}
                    {r.deliverables && (
                      <p className="text-xs text-text-secondary mt-1">{r.deliverables}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
