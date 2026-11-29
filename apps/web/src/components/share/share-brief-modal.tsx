"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Check, Copy, Globe, Link2, Lock, RefreshCw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiClient } from "@/lib/api";

interface ShareConfig {
  enabled: boolean;
  visibility: "anyone" | "emails";
  allowed_emails: string[];
  token?: string | null;
  share_url?: string | null;
}

interface ShareBriefModalProps {
  open: boolean;
  resourceType: "project" | "competition" | "research";
  resourceId: string;
  workspaceId: string;
  resourceTitle: string;
  canEdit: boolean;
  onClose: () => void;
}

export function ShareBriefModal({
  open,
  resourceType,
  resourceId,
  workspaceId,
  resourceTitle,
  canEdit,
  onClose,
}: ShareBriefModalProps) {
  const [entered, setEntered] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [enabled, setEnabled] = useState(false);
  const [visibility, setVisibility] = useState<"anyone" | "emails">("anyone");
  const [allowedEmails, setAllowedEmails] = useState<string[]>([]);
  const [emailInput, setEmailInput] = useState("");
  const [shareUrl, setShareUrl] = useState<string | null>(null);

  const loadConfig = useCallback(async () => {
    if (!open) return;
    setLoading(true);
    setError(null);
    try {
      const res = await ApiClient.request<ShareConfig>(
        `/share/${resourceType}/${resourceId}?workspace_id=${workspaceId}`
      );
      if (res.success && res.data) {
        setEnabled(res.data.enabled);
        setVisibility(res.data.visibility);
        setAllowedEmails(res.data.allowed_emails || []);
        setShareUrl(res.data.share_url || null);
      } else if (res.error) {
        setError(res.error.message);
      }
    } finally {
      setLoading(false);
    }
  }, [open, resourceType, resourceId, workspaceId]);

  useEffect(() => {
    if (!open) {
      setEntered(false);
      return;
    }
    const raf = requestAnimationFrame(() => setEntered(true));
    loadConfig();
    return () => {
      cancelAnimationFrame(raf);
    };
  }, [open, loadConfig]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, saving, onClose]);

  if (!open) return null;

  const addEmailsFromInput = () => {
    const raw = emailInput.trim();
    if (!raw) return;
    const incoming = raw
      .split(/[,\s]+/)
      .map((e) => e.trim().toLowerCase())
      .filter((e) => e.includes("@"));
    if (incoming.length === 0) return;
    setAllowedEmails((prev) => {
      const set = new Set(prev);
      incoming.forEach((e) => set.add(e));
      return Array.from(set);
    });
    setEmailInput("");
  };

  const saveShare = async (nextEnabled = enabled, regenerate = false) => {
    if (!canEdit) return;
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      const res = await ApiClient.request<ShareConfig>(
        `/share/${resourceType}/${resourceId}?workspace_id=${workspaceId}`,
        {
          method: "POST",
          body: JSON.stringify({
            enabled: nextEnabled,
            visibility,
            allowed_emails: allowedEmails,
            regenerate_token: regenerate,
          }),
        }
      );
      if (!res.success || !res.data) {
        setError(res.error?.message || "Failed to update share settings.");
        return;
      }
      setEnabled(res.data.enabled);
      setVisibility(res.data.visibility);
      setAllowedEmails(res.data.allowed_emails || []);
      setShareUrl(res.data.share_url || null);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch {
      setError("Network error while saving share settings.");
    } finally {
      setSaving(false);
    }
  };

  const displayShareUrl = shareUrl
    ? typeof window !== "undefined"
      ? shareUrl.replace(/^https?:\/\/[^/]+/, window.location.origin)
      : shareUrl
    : null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 transition-opacity duration-200 ${
        entered ? "opacity-100" : "opacity-0"
      }`}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-md"
        onClick={() => {
          if (!saving) onClose();
        }}
      />

      <div
        className={`relative z-10 w-full max-w-lg rounded-[14px] border border-border-primary bg-surface-primary shadow-2xl p-5 space-y-4 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          entered ? "scale-100 translate-y-0 opacity-100" : "scale-95 translate-y-2 opacity-0"
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-medium text-text-primary flex items-center gap-2">
              <Link2 className="w-4 h-4 text-text-secondary" />
              <span>Share Brief</span>
            </h2>
            <p className="text-[11px] font-mono text-text-muted mt-0.5 truncate max-w-sm">
              {resourceTitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-[6px] text-text-muted hover:text-text-primary hover:bg-surface-hover transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="p-2.5 rounded-[6px] bg-semantic-danger/10 border border-semantic-danger/30 text-xs text-semantic-danger">
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-8 text-center text-xs font-mono text-text-muted">
            Loading share settings...
          </div>
        ) : (
          <div className="space-y-4">
            {/* Enable toggle */}
            <label className="flex items-center justify-between p-3 rounded-[8px] border border-border-subtle bg-surface-secondary/20 cursor-pointer">
              <div>
                <div className="text-xs font-medium text-text-primary">Enable Shareable Link</div>
                <div className="text-[11px] text-text-muted">
                  Generate a unique read-only brief URL for this{" "}
                  {resourceType === "project"
                    ? "project"
                    : resourceType === "competition"
                    ? "hackathon"
                    : "research paper"}
                  .
                </div>
              </div>
              <input
                type="checkbox"
                disabled={!canEdit}
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="rounded border-border-primary bg-surface-secondary"
              />
            </label>

            {/* Visibility mode */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={!canEdit}
                onClick={() => setVisibility("anyone")}
                className={`p-3 rounded-[8px] border text-left transition-colors ${
                  visibility === "anyone"
                    ? "border-text-primary bg-surface-secondary/60"
                    : "border-border-subtle bg-surface-secondary/10 hover:bg-surface-hover"
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-medium text-text-primary">
                  <Globe className="w-3.5 h-3.5 text-text-secondary" />
                  <span>Anyone with link</span>
                </div>
                <p className="text-[11px] text-text-muted mt-1">
                  Opens directly in any browser tab.
                </p>
              </button>

              <button
                type="button"
                disabled={!canEdit}
                onClick={() => setVisibility("emails")}
                className={`p-3 rounded-[8px] border text-left transition-colors ${
                  visibility === "emails"
                    ? "border-text-primary bg-surface-secondary/60"
                    : "border-border-subtle bg-surface-secondary/10 hover:bg-surface-hover"
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-medium text-text-primary">
                  <Lock className="w-3.5 h-3.5 text-text-secondary" />
                  <span>Specific emails</span>
                </div>
                <p className="text-[11px] text-text-muted mt-1">
                  Only signed-in emails listed below can view.
                </p>
              </button>
            </div>

            {/* Email allowlist */}
            {visibility === "emails" && (
              <div className="p-3 rounded-[8px] border border-border-subtle bg-surface-secondary/20 space-y-2.5">
                <label className="block text-[11px] font-medium text-text-secondary">
                  Allowed Email Addresses
                </label>
                <div className="flex items-center gap-1.5">
                  <Input
                    type="email"
                    disabled={!canEdit}
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addEmailsFromInput();
                      }
                    }}
                    placeholder="alice@example.com, bob@example.com"
                    className="flex-1"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={!canEdit}
                    onClick={addEmailsFromInput}
                  >
                    Add
                  </Button>
                </div>
                {allowedEmails.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {allowedEmails.map((email) => (
                      <span
                        key={email}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[5px] border border-border-primary bg-surface-primary text-[11px] font-mono text-text-primary"
                      >
                        <span>{email}</span>
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() =>
                              setAllowedEmails((prev) => prev.filter((e) => e !== email))
                            }
                            className="text-text-muted hover:text-semantic-danger"
                          >
                            <X className="w-2.5 h-2.5" />
                          </button>
                        )}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Generated link */}
            {enabled && displayShareUrl && (
              <div className="p-3 rounded-[8px] border border-border-primary bg-surface-secondary/30 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono text-text-muted">Unique Share URL</span>
                  <div className="flex items-center gap-1.5">
                    {canEdit && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => saveShare(true, true)}
                        title="Regenerate link"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded border border-border-subtle bg-surface-primary hover:bg-surface-hover text-[11px] text-text-secondary"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Rotate</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        await navigator.clipboard.writeText(displayShareUrl);
                        setCopied(true);
                        setTimeout(() => setCopied(false), 2000);
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded border border-border-primary bg-surface-primary hover:bg-surface-hover text-[11px] text-text-primary"
                    >
                      {copied ? (
                        <Check className="w-3 h-3 text-semantic-success" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>{copied ? "Copied" : "Copy"}</span>
                    </button>
                  </div>
                </div>
                <div className="font-mono text-[11px] text-text-secondary break-all bg-canvas p-2 rounded border border-border-subtle select-all">
                  {displayShareUrl}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-border-subtle">
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Close
          </Button>
          {canEdit && (
            <Button
              type="button"
              size="sm"
              disabled={saving}
              onClick={() => saveShare(enabled, false)}
              className={
                saved
                  ? "bg-semantic-success text-white hover:bg-semantic-success/90 border-0 gap-1.5"
                  : ""
              }
            >
              {saving ? (
                "Saving..."
              ) : saved ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Saved</span>
                </>
              ) : shareUrl ? (
                "Save Share Settings"
              ) : (
                "Create Share Link"
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
