"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ExternalLink,
  Link2,
  Paperclip,
  Pencil,
  Plus,
  StickyNote as StickyNoteIcon,
  Trash2,
  User as UserIcon,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MarkdownEditor, MarkdownViewer } from "@/components/ui/markdown-editor";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { ApiClient } from "@/lib/api";

interface StickyLink {
  label: string;
  url: string;
}

interface StickyAttachment {
  name: string;
  url: string;
}

interface StickyNoteItem {
  id: string;
  workspace_id: string;
  resource_type: "project" | "competition";
  resource_id: string;
  title: string;
  description?: string | null;
  links: StickyLink[];
  attachments: StickyAttachment[];
  color: string;
  created_by: string;
  author_name: string;
  created_at: string;
  updated_at: string;
}

interface StickyNotesBoardProps {
  workspaceId: string;
  resourceType: "project" | "competition";
  resourceId: string;
  readOnly?: boolean;
}

const PRESET_COLORS = [
  "#fef08a", // Warm Yellow
  "#fed7aa", // Peach
  "#fecdd3", // Soft Rose
  "#bbf7d0", // Mint
  "#bfdbfe", // Sky
  "#e9d5ff", // Lavender
  "#27272a", // Charcoal
];

function isLightHex(hex: string): boolean {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return true;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.58;
}

export function StickyNotesBoard({
  workspaceId,
  resourceType,
  resourceId,
  readOnly = false,
}: StickyNotesBoardProps) {
  const { user } = useWorkspace();
  const [notes, setNotes] = useState<StickyNoteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal state (either viewing/editing an existing note, or creating a new note)
  const [modalOpen, setModalOpen] = useState(false);
  const [shouldRenderModal, setShouldRenderModal] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);

  const [activeNote, setActiveNote] = useState<StickyNoteItem | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  // Form fields (used for both Create and Edit)
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState("#fef08a");
  const [links, setLinks] = useState<StickyLink[]>([]);
  const [attachments, setAttachments] = useState<StickyAttachment[]>([]);
  const [saving, setSaving] = useState(false);

  const loadNotes = useCallback(async () => {
    if (!workspaceId || !resourceId) return;
    setLoading(true);
    try {
      const res = await ApiClient.request<StickyNoteItem[]>(
        `/sticky-notes?workspace_id=${workspaceId}&resource_type=${resourceType}&resource_id=${resourceId}`
      );
      if (res.success && res.data) {
        setNotes(res.data);
      }
    } finally {
      setLoading(false);
    }
  }, [workspaceId, resourceType, resourceId]);

  useEffect(() => {
    loadNotes();
  }, [loadNotes]);

  // Smooth modal mount/unmount lifecycle
  useEffect(() => {
    if (modalOpen) {
      setShouldRenderModal(true);
      const raf = requestAnimationFrame(() => {
        requestAnimationFrame(() => setModalVisible(true));
      });
      return () => cancelAnimationFrame(raf);
    } else {
      setModalVisible(false);
      const timer = setTimeout(() => {
        setShouldRenderModal(false);
        setActiveNote(null);
        setIsEditing(false);
      }, 220);
      return () => clearTimeout(timer);
    }
  }, [modalOpen]);

  const openCreateModal = () => {
    setError(null);
    setActiveNote(null);
    setIsEditing(true);
    setTitle("");
    setDescription("");
    setColor("#fef08a");
    setLinks([]);
    setAttachments([]);
    setModalOpen(true);
  };

  const openViewModal = (note: StickyNoteItem) => {
    setError(null);
    setActiveNote(note);
    setIsEditing(false);
    setTitle(note.title);
    setDescription(note.description || "");
    setColor(note.color || "#fef08a");
    setLinks(note.links || []);
    setAttachments(note.attachments || []);
    setModalOpen(true);
  };

  const closeModal = () => setModalOpen(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    setError(null);

    const cleanLinks = links.filter((l) => l.label.trim() && l.url.trim());
    const cleanAttachments = attachments.filter((a) => a.name.trim() && a.url.trim());

    try {
      if (activeNote) {
        const res = await ApiClient.request<StickyNoteItem>(`/sticky-notes/${activeNote.id}`, {
          method: "PATCH",
          body: JSON.stringify({
            title: title.trim(),
            description: description.trim() || null,
            color,
            links: cleanLinks,
            attachments: cleanAttachments,
          }),
        });
        if (!res.success || !res.data) {
          setError(res.error?.message || "Failed to update sticky note.");
          return;
        }
        setActiveNote(res.data);
        setIsEditing(false);
        await loadNotes();
      } else {
        const res = await ApiClient.request<StickyNoteItem>(
          `/sticky-notes?workspace_id=${workspaceId}`,
          {
            method: "POST",
            body: JSON.stringify({
              resource_type: resourceType,
              resource_id: resourceId,
              title: title.trim(),
              description: description.trim() || null,
              color,
              links: cleanLinks,
              attachments: cleanAttachments,
            }),
          }
        );
        if (!res.success) {
          setError(res.error?.message || "Failed to create sticky note.");
          return;
        }
        closeModal();
        await loadNotes();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (noteId: string) => {
    setError(null);
    const res = await ApiClient.request(`/sticky-notes/${noteId}`, { method: "DELETE" });
    if (!res.success) {
      setError(res.error?.message || "Failed to delete sticky note.");
      return;
    }
    closeModal();
    await loadNotes();
  };

  const isCreator = !readOnly && (activeNote ? activeNote.created_by === user?.id : true);

  if (readOnly && !loading && notes.length === 0) {
    return null;
  }

  return (
    <div className="p-5 rounded-[12px] border border-border-primary bg-surface-primary shadow-specular-top space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-medium text-text-primary flex items-center gap-2">
            <StickyNoteIcon className="w-4 h-4 text-text-secondary" />
            <span>Sticky Notes &amp; Pinned Ideas</span>
          </h2>
          <p className="text-[11px] text-text-muted mt-0.5">
            {readOnly
              ? "Pinned ideas and references. Click any square note to expand."
              : "Pin ideas, references, links, and attachments. Click any square note to expand; only the creator can edit."}
          </p>
        </div>
        {!readOnly && (
          <Button size="sm" variant="secondary" onClick={openCreateModal} className="gap-1.5">
            <Plus className="w-3.5 h-3.5" />
            <span>Pin Idea</span>
          </Button>
        )}
      </div>

      {loading ? (
        <div className="text-xs font-mono text-text-muted py-4">Loading sticky notes...</div>
      ) : notes.length === 0 ? (
        <div className="py-8 text-center border border-dashed border-border-subtle rounded-[8px]">
          <p className="text-xs text-text-muted mb-2">No sticky notes pinned yet.</p>
          {!readOnly && (
            <Button size="sm" variant="secondary" onClick={openCreateModal}>
              Create first sticky note
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {notes.map((note) => {
            const light = isLightHex(note.color);
            return (
              <button
                key={note.id}
                type="button"
                onClick={() => openViewModal(note)}
                style={{ backgroundColor: note.color }}
                className={`aspect-square p-3.5 rounded-[10px] border border-black/15 text-left flex flex-col justify-between transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-lg focus:outline-none ${
                  light ? "text-zinc-900" : "text-zinc-100"
                }`}
              >
                <div className="space-y-1.5 min-h-0">
                  <div className="text-xs font-semibold leading-snug line-clamp-3">
                    {note.title}
                  </div>
                  {(note.links.length > 0 || note.attachments.length > 0) && (
                    <div
                      className={`text-[10px] font-mono opacity-75 flex items-center gap-2 ${
                        light ? "text-zinc-800" : "text-zinc-200"
                      }`}
                    >
                      {note.links.length > 0 && <span>{note.links.length} link</span>}
                      {note.attachments.length > 0 && (
                        <span>{note.attachments.length} file</span>
                      )}
                    </div>
                  )}
                </div>

                <div
                  className={`pt-2 border-t flex items-center gap-1.5 text-[10px] font-mono truncate ${
                    light ? "border-black/10 text-zinc-800" : "border-white/15 text-zinc-200"
                  }`}
                >
                  <UserIcon className="w-3 h-3 flex-shrink-0 opacity-75" />
                  <span className="truncate">{note.author_name}</span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Expanded / Create / Edit Modal (strictly follows VOID website theme, never custom color) */}
      {shouldRenderModal && (
        <div
          className={`fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md transition-opacity duration-200 ease-out ${
            modalVisible ? "opacity-100" : "opacity-0 pointer-events-none"
          }`}
          onClick={closeModal}
          role="dialog"
          aria-modal="true"
        >
          <div
            className={`w-full max-w-2xl max-h-[85vh] rounded-[12px] border border-border-primary bg-surface-elevated text-text-primary shadow-elevation-modal flex flex-col overflow-hidden transform-gpu transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              modalVisible
                ? "translate-y-0 scale-100 opacity-100"
                : "translate-y-8 scale-[0.97] opacity-0"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-5 py-3.5 border-b border-border-subtle flex items-center justify-between gap-3 flex-shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <StickyNoteIcon className="w-4 h-4 text-text-secondary flex-shrink-0" />
                <span className="text-sm font-medium text-text-primary truncate">
                  {activeNote
                    ? isEditing
                      ? "Edit Sticky Note"
                      : activeNote.title
                    : "New Sticky Note"}
                </span>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                {activeNote && isCreator && !isEditing && (
                  <>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setIsEditing(true)}
                      className="gap-1.5"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleDelete(activeNote.id)}
                      className="gap-1.5 text-semantic-danger hover:text-semantic-danger"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </Button>
                  </>
                )}
                <button
                  type="button"
                  onClick={closeModal}
                  className="p-1.5 rounded-[4px] text-text-muted hover:text-text-primary hover:bg-surface-hover transition-colors"
                  aria-label="Close modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-4">
              {error && (
                <div className="p-2.5 rounded-[6px] bg-semantic-danger/10 border border-semantic-danger/30 text-xs text-semantic-danger">
                  {error}
                </div>
              )}

              {isEditing ? (
                <form id="sticky-note-form" onSubmit={handleSave} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-mono text-text-muted mb-1.5">
                        Title
                      </label>
                      <Input
                        required
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Idea or pinned note title..."
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-mono text-text-muted mb-1.5">
                        Preview Card Color
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={color}
                          onChange={(e) => setColor(e.target.value)}
                          className="h-8 w-10 rounded-[6px] border border-border-primary bg-surface-primary cursor-pointer p-0.5"
                          title="Pick custom card color"
                        />
                        <div className="flex items-center gap-1 flex-wrap">
                          {PRESET_COLORS.map((c) => (
                            <button
                              key={c}
                              type="button"
                              onClick={() => setColor(c)}
                              style={{ backgroundColor: c }}
                              className={`w-4 h-4 rounded-full border ${
                                color.toLowerCase() === c.toLowerCase()
                                  ? "border-white ring-1 ring-white"
                                  : "border-border-strong"
                              }`}
                              title={c}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono text-text-muted mb-1.5">
                      Description (Markdown supported)
                    </label>
                    <MarkdownEditor
                      value={description}
                      onChange={setDescription}
                      minHeight={120}
                      placeholder="Write out the idea, architecture sketch, or notes..."
                    />
                  </div>

                  {/* Links */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-mono text-text-muted">Links</label>
                      <button
                        type="button"
                        onClick={() => setLinks((prev) => [...prev, { label: "", url: "" }])}
                        className="text-[11px] font-mono text-text-secondary hover:text-text-primary flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Add Link</span>
                      </button>
                    </div>
                    {links.map((lnk, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <Input
                          value={lnk.label}
                          onChange={(e) =>
                            setLinks((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, label: e.target.value } : item
                              )
                            )
                          }
                          placeholder="Label (e.g. Figma)"
                          className="w-1/3"
                        />
                        <Input
                          value={lnk.url}
                          onChange={(e) =>
                            setLinks((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, url: e.target.value } : item
                              )
                            )
                          }
                          placeholder="https://..."
                          className="flex-1"
                        />
                        <button
                          type="button"
                          onClick={() => setLinks((prev) => prev.filter((_, i) => i !== idx))}
                          className="p-1.5 text-text-muted hover:text-semantic-danger"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Attachments */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-mono text-text-muted">
                        Attachments (File / Asset URLs)
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setAttachments((prev) => [...prev, { name: "", url: "" }])
                        }
                        className="text-[11px] font-mono text-text-secondary hover:text-text-primary flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Add Attachment</span>
                      </button>
                    </div>
                    {attachments.map((att, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <Input
                          value={att.name}
                          onChange={(e) =>
                            setAttachments((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, name: e.target.value } : item
                              )
                            )
                          }
                          placeholder="File name (e.g. architecture.pdf)"
                          className="w-1/3"
                        />
                        <Input
                          value={att.url}
                          onChange={(e) =>
                            setAttachments((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, url: e.target.value } : item
                              )
                            )
                          }
                          placeholder="https://..."
                          className="flex-1"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setAttachments((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="p-1.5 text-text-muted hover:text-semantic-danger"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </form>
              ) : (
                activeNote && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-text-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <UserIcon className="w-3.5 h-3.5" />
                        <span>Created by {activeNote.author_name}</span>
                      </span>
                      <span>·</span>
                      <span>{new Date(activeNote.created_at).toLocaleString()}</span>
                    </div>

                    <div className="p-4 rounded-[8px] border border-border-subtle bg-surface-primary">
                      <MarkdownViewer
                        content={activeNote.description}
                        emptyFallback="No description added."
                      />
                    </div>

                    {activeNote.links.length > 0 && (
                      <div className="space-y-2">
                        <div className="text-[11px] font-mono uppercase tracking-wider text-text-muted">
                          Links
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {activeNote.links.map((lnk, idx) => (
                            <a
                              key={idx}
                              href={lnk.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[6px] border border-border-subtle bg-surface-primary hover:bg-surface-hover text-xs text-text-primary transition-colors"
                            >
                              <Link2 className="w-3.5 h-3.5 text-text-muted" />
                              <span>{lnk.label}</span>
                              <ExternalLink className="w-3 h-3 text-text-muted" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}

                    {activeNote.attachments.length > 0 && (
                      <div className="space-y-2">
                        <div className="text-[11px] font-mono uppercase tracking-wider text-text-muted">
                          Attachments
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {activeNote.attachments.map((att, idx) => (
                            <a
                              key={idx}
                              href={att.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[6px] border border-border-subtle bg-surface-primary hover:bg-surface-hover text-xs text-text-primary transition-colors"
                            >
                              <Paperclip className="w-3.5 h-3.5 text-text-muted" />
                              <span>{att.name}</span>
                              <ExternalLink className="w-3 h-3 text-text-muted" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )
              )}
            </div>

            {/* Footer (shown during create/edit) */}
            {isEditing && (
              <div className="px-5 py-3 border-t border-border-subtle flex items-center justify-end gap-2 flex-shrink-0">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    if (activeNote) setIsEditing(false);
                    else closeModal();
                  }}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  form="sticky-note-form"
                  size="sm"
                  variant="primary"
                  disabled={saving}
                >
                  {saving ? "Saving..." : activeNote ? "Save Changes" : "Pin Sticky Note"}
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
