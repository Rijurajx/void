"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface ConfirmDeleteModalProps {
  open: boolean;
  entityType: "workspace" | "project" | "hackathon" | "research";
  targetName: string;
  description?: string;
  loading?: boolean;
  error?: string | null;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
}

export function ConfirmDeleteModal({
  open,
  entityType,
  targetName,
  description,
  loading = false,
  error = null,
  onClose,
  onConfirm,
}: ConfirmDeleteModalProps) {
  const [typed, setTyped] = useState("");
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    if (!open) {
      setEntered(false);
      setTyped("");
      return;
    }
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

  const isExactMatch = typed === targetName;
  const label =
    entityType === "workspace"
      ? "Workspace"
      : entityType === "project"
      ? "Project"
      : entityType === "hackathon"
      ? "Hackathon"
      : "Research";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isExactMatch || loading) return;
    await onConfirm();
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 transition-opacity duration-200 ${
        entered ? "opacity-100" : "opacity-0"
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-delete-title"
    >
      {/* Blurred backdrop */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-md"
        onClick={() => {
          if (!loading) onClose();
        }}
      />

      {/* Centered modal */}
      <form
        onSubmit={handleSubmit}
        className={`relative z-10 w-full max-w-md rounded-[14px] border border-border-primary bg-surface-primary shadow-2xl p-5 space-y-4 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          entered ? "scale-100 translate-y-0 opacity-100" : "scale-95 translate-y-2 opacity-0"
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[8px] border border-semantic-danger/30 bg-semantic-danger/10 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4 text-semantic-danger" />
            </div>
            <div>
              <h2
                id="confirm-delete-title"
                className="text-sm font-medium text-text-primary"
              >
                Delete {label}
              </h2>
              <p className="text-[11px] font-mono text-text-muted">
                This action cannot be undone
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            aria-label="Close"
            className="p-1 rounded-[6px] text-text-muted hover:text-text-primary hover:bg-surface-hover transition-colors disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-text-secondary leading-relaxed">
          {description ||
            `Are you sure you want to permanently delete this ${entityType}? All associated items and links will be removed.`}
        </p>

        {error && (
          <div className="p-2.5 rounded-[6px] bg-semantic-danger/10 border border-semantic-danger/30 text-xs text-semantic-danger">
            {error}
          </div>
        )}

        <div className="space-y-1.5">
          <label className="block text-[11px] text-text-muted">
            Type{" "}
            <span className="font-mono text-text-primary bg-surface-secondary px-1.5 py-0.5 rounded border border-border-subtle select-all">
              {targetName}
            </span>{" "}
            to confirm:
          </label>
          <Input
            autoFocus
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder={targetName}
            disabled={loading}
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-border-subtle">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onClose}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            size="sm"
            disabled={!isExactMatch || loading}
            className="bg-semantic-danger text-white hover:bg-semantic-danger/90 border-0 disabled:opacity-40"
          >
            {loading ? "Deleting..." : `Delete ${label}`}
          </Button>
        </div>
      </form>
    </div>
  );
}
