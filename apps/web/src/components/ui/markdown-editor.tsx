"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { markdownToHtml } from "@/lib/markdown-to-html";
import { enhanceMarkdownContainer } from "@/lib/render-rich-markdown";
import {
  Bold,
  Code,
  Eye,
  FileCode2,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListChecks,
  ListOrdered,
  Minus,
  Pencil,
  Quote,
  Strikethrough,
} from "lucide-react";

interface MarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  minHeight?: number;
  disabled?: boolean;
  className?: string;
}

export function MarkdownViewer({
  content,
  emptyFallback = "No description provided.",
  className = "",
}: {
  content?: string | null;
  emptyFallback?: string;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const renderedHtml = useMemo(() => {
    if (!content || !content.trim()) return "";
    return markdownToHtml(content);
  }, [content]);

  useEffect(() => {
    if (renderedHtml) {
      enhanceMarkdownContainer(containerRef.current);
    }
  }, [renderedHtml]);

  if (!content || !content.trim()) {
    return <p className={`text-xs text-text-muted italic ${className}`}>{emptyFallback}</p>;
  }

  return (
    <div className={className}>
      <style jsx global>{`
        .void-md-viewer h1 {
          font-size: 1rem;
          font-weight: 600;
          color: #f4f4f5;
          margin: 0.75rem 0 0.35rem;
        }
        .void-md-viewer h2 {
          font-size: 0.875rem;
          font-weight: 600;
          color: #f4f4f5;
          margin: 0.65rem 0 0.3rem;
        }
        .void-md-viewer h3,
        .void-md-viewer h4 {
          font-size: 0.75rem;
          font-weight: 600;
          color: #e4e4e7;
          margin: 0.5rem 0 0.25rem;
        }
        .void-md-viewer p {
          font-size: 0.75rem;
          line-height: 1.6;
          color: #a1a1aa;
          margin: 0 0 0.45rem;
        }
        .void-md-viewer ul,
        .void-md-viewer ol {
          font-size: 0.75rem;
          color: #a1a1aa;
          margin: 0.35rem 0 0.55rem 1.25rem;
        }
        .void-md-viewer ul {
          list-style-type: disc;
        }
        .void-md-viewer ol {
          list-style-type: decimal;
        }
        .void-md-viewer ul.contains-task-list {
          list-style: none;
          margin-left: 0.15rem;
        }
        .void-md-viewer li.task-list-item {
          display: flex;
          align-items: flex-start;
          gap: 0.45rem;
        }
        .void-md-viewer li.task-list-item > input[type="checkbox"] {
          margin-top: 0.2rem;
          accent-color: #f4f4f5;
        }
        .void-md-viewer blockquote {
          border-left: 2px solid #52525b;
          padding-left: 0.75rem;
          margin: 0.45rem 0;
          font-size: 0.75rem;
          color: #a1a1aa;
          font-style: italic;
        }
        .void-md-viewer code {
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: 11px;
          background: #141416;
          border: 1px solid #272729;
          padding: 0.08rem 0.3rem;
          border-radius: 4px;
          color: #f4f4f5;
        }
        .void-md-viewer pre {
          background: #080809;
          border: 1px solid #272729;
          border-radius: 6px;
          padding: 0.75rem;
          margin: 0.5rem 0;
          overflow-x: auto;
        }
        .void-md-viewer pre code {
          background: transparent;
          border: none;
          padding: 0;
          font-size: 11px;
          color: #e4e4e7;
        }
        .void-md-viewer table {
          width: 100%;
          border-collapse: collapse;
          margin: 0.6rem 0;
          font-size: 0.75rem;
        }
        .void-md-viewer th,
        .void-md-viewer td {
          border: 1px solid #272729;
          padding: 0.35rem 0.55rem;
          color: #d4d4d8;
        }
        .void-md-viewer th {
          background: #141416;
          font-weight: 600;
          color: #f4f4f5;
        }
        .void-md-viewer hr {
          border: none;
          border-top: 1px solid #272729;
          margin: 0.65rem 0;
        }
        .void-md-viewer a {
          color: #f4f4f5;
          text-decoration: underline;
        }
        .void-md-viewer img {
          max-width: 100%;
          border-radius: 6px;
          border: 1px solid #272729;
          margin: 0.45rem 0;
        }
        .void-md-viewer .footnotes {
          margin-top: 0.75rem;
          padding-top: 0.5rem;
          border-top: 1px solid #272729;
          font-size: 11px;
          color: #71717a;
        }
      `}</style>
      <div
        ref={containerRef}
        className="void-md-viewer"
        dangerouslySetInnerHTML={{ __html: renderedHtml }}
      />
    </div>
  );
}

export function MarkdownEditor({
  value,
  onChange,
  placeholder = "Write in Markdown...",
  minHeight = 96,
  disabled = false,
  className = "",
}: MarkdownEditorProps) {
  const [preview, setPreview] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el || preview) return;
    el.style.height = "auto";
    el.style.height = `${Math.max(minHeight, el.scrollHeight)}px`;
  }, [value, minHeight, preview]);

  const toggleInlineWrap = (marker: string, fallback = "text") => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const mLen = marker.length;
    const selected = value.slice(start, end);

    const BLOCK_PREFIX_RE =
      /^(\s*(?:#{1,6}\s+|-\s+\[[ xX]\]\s+|[-*]\s+|\d+\.\s+|>\s+))/;

    const isSegWrapped = (seg: string) => {
      if (seg.length < mLen * 2) return false;
      if (!seg.startsWith(marker) || !seg.endsWith(marker)) return false;
      if (marker === "*") {
        // *text* or ***text*** has italic; **text** alone does not
        const hasBoldOnly =
          seg.startsWith("**") &&
          seg.endsWith("**") &&
          !(seg.startsWith("***") && seg.endsWith("***"));
        return !hasBoldOnly;
      }
      return true;
    };

    const toggleSeg = (seg: string) => {
      if (isSegWrapped(seg)) {
        return seg.slice(mLen, seg.length - mLen);
      }
      return marker + (seg || fallback) + marker;
    };

    const lineStart = value.lastIndexOf("\n", Math.max(0, start - 1)) + 1;
    const startsAtLineBoundary = start === lineStart;

    // If selection spans multiple lines OR starts at a line boundary with a block prefix (e.g. "# test"),
    // preserve the block prefix outside the inline formatting.
    if (
      selected &&
      (selected.includes("\n") ||
        (startsAtLineBoundary && BLOCK_PREFIX_RE.test(selected)))
    ) {
      const lines = selected.split("\n");
      const targetLines = lines.filter((l) => {
        const m = l.match(BLOCK_PREFIX_RE);
        const body = m ? l.slice(m[1].length) : l;
        return body.trim().length > 0;
      });
      const allWrapped =
        targetLines.length > 0 &&
        targetLines.every((l) => {
          const m = l.match(BLOCK_PREFIX_RE);
          const body = m ? l.slice(m[1].length) : l;
          return isSegWrapped(body);
        });

      const updated = lines
        .map((l) => {
          const m = l.match(BLOCK_PREFIX_RE);
          const prefix = m ? m[1] : "";
          const body = m ? l.slice(prefix.length) : l;
          if (!body.trim() && lines.length > 1) return l;
          if (allWrapped) {
            return prefix + (isSegWrapped(body) ? body.slice(mLen, body.length - mLen) : body);
          }
          if (isSegWrapped(body)) return l;
          return prefix + marker + (body || fallback) + marker;
        })
        .join("\n");

      const next = value.slice(0, start) + updated + value.slice(end);
      onChange(next);
      requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(start, start + updated.length);
      });
      return;
    }

    const isWrappedAround = () => {
      if (start < mLen || value.length - end < mLen) return false;
      const before = value.slice(start - mLen, start);
      const after = value.slice(end, end + mLen);
      if (before !== marker || after !== marker) return false;
      if (marker === "*") {
        const charBefore = start >= 2 ? value[start - 2] : "";
        const charAfter = end + 1 < value.length ? value[end + 1] : "";
        const threeBefore = start >= 3 ? value[start - 3] : "";
        const threeAfter = end + 2 < value.length ? value[end + 2] : "";
        // If surrounded by exactly ** (not ***), it's bold-only, not italic
        if ((charBefore === "*" && threeBefore !== "*") || (charAfter === "*" && threeAfter !== "*")) {
          return false;
        }
      }
      return true;
    };

    if (selected && isSegWrapped(selected)) {
      const inner = selected.slice(mLen, selected.length - mLen);
      const next = value.slice(0, start) + inner + value.slice(end);
      onChange(next);
      requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(start, start + inner.length);
      });
      return;
    }

    if (isWrappedAround()) {
      const next =
        value.slice(0, start - mLen) + selected + value.slice(end + mLen);
      onChange(next);
      requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(start - mLen, end - mLen);
      });
      return;
    }

    const updated = toggleSeg(selected);
    const next = value.slice(0, start) + updated + value.slice(end);
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      const cursorStart = start + mLen;
      el.setSelectionRange(cursorStart, start + updated.length - mLen);
    });
  };

  const toggleLinePrefix = (
    kind: "h1" | "h2" | "h3" | "ul" | "ol" | "task" | "quote"
  ) => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;

    const blockStart = value.lastIndexOf("\n", Math.max(0, start - 1)) + 1;
    // If end is right at the start of a new line and start < end, don't include that trailing line
    const effectiveEnd = end > start && value[end - 1] === "\n" ? end - 1 : end;
    const nextNewline = value.indexOf("\n", effectiveEnd);
    const blockEnd = nextNewline === -1 ? value.length : nextNewline;

    const selectedBlock = value.slice(blockStart, blockEnd);
    const lines = selectedBlock.split("\n");

    const prefixPatterns: Record<typeof kind, RegExp> = {
      h1: /^#\s+/,
      h2: /^##\s+/,
      h3: /^###\s+/,
      task: /^-\s+\[[ xX]\]\s+/,
      ul: /^[-*]\s+(?!\[[ xX]\]\s+)/,
      ol: /^\d+\.\s+/,
      quote: /^>\s+/,
    };

    const anyPrefixRegex =
      /^(#{1,6}\s+|-\s+\[[ xX]\]\s+|[-*]\s+|\d+\.\s+|>\s+)/;

    const nonEmptyLines = lines.filter((l) => l.trim().length > 0);
    const targetLines = nonEmptyLines.length > 0 ? nonEmptyLines : lines;
    const allMatchTarget = targetLines.every((l) =>
      prefixPatterns[kind].test(l.trimStart())
    );

    const targetPrefix = (idx: number) => {
      switch (kind) {
        case "h1":
          return "# ";
        case "h2":
          return "## ";
        case "h3":
          return "### ";
        case "ul":
          return "- ";
        case "task":
          return "- [ ] ";
        case "quote":
          return "> ";
        case "ol":
          return `${idx + 1}. `;
      }
    };

    let olIdx = 0;
    const updatedLines = lines.map((line) => {
      const leadingWsMatch = line.match(/^(\s*)/);
      const leadingWs = leadingWsMatch ? leadingWsMatch[1] : "";
      const rest = line.slice(leadingWs.length);
      const stripped = rest.replace(anyPrefixRegex, "");

      if (allMatchTarget) {
        return leadingWs + stripped;
      }
      if (line.trim().length === 0 && lines.length > 1) {
        return line;
      }
      const prefix = targetPrefix(olIdx++);
      return leadingWs + prefix + stripped;
    });

    const replacement = updatedLines.join("\n");
    const next = value.slice(0, blockStart) + replacement + value.slice(blockEnd);
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      if (start === end && lines.length === 1) {
        const pos = blockStart + replacement.length;
        el.setSelectionRange(pos, pos);
      } else {
        el.setSelectionRange(blockStart, blockStart + replacement.length);
      }
    });
  };

  const insertLink = () => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = value.slice(start, end);

    const linkMatch = selected.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      const next = value.slice(0, start) + linkMatch[1] + value.slice(end);
      onChange(next);
      requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(start, start + linkMatch[1].length);
      });
      return;
    }

    if (/^https?:\/\//i.test(selected.trim())) {
      const label = "link text";
      const snippet = `[${label}](${selected.trim()})`;
      const next = value.slice(0, start) + snippet + value.slice(end);
      onChange(next);
      requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(start + 1, start + 1 + label.length);
      });
      return;
    }

    const label = selected || "link text";
    const snippet = `[${label}](https://)`;
    const next = value.slice(0, start) + snippet + value.slice(end);
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      const urlStart = start + label.length + 3;
      el.setSelectionRange(urlStart, urlStart + 8);
    });
  };

  const insertCodeBlock = () => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = value.slice(start, end);
    const padBefore = start > 0 && value[start - 1] !== "\n" ? "\n" : "";
    const content = selected || "// code";
    const block = `${padBefore}\`\`\`\n${content}\n\`\`\`\n`;
    const next = value.slice(0, start) + block + value.slice(end);
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      const codeStart = start + padBefore.length + 4;
      el.setSelectionRange(codeStart, codeStart + content.length);
    });
  };

  const insertBlock = (block: string) => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const padBefore = start > 0 && value[start - 1] !== "\n" ? "\n" : "";
    const next = value.slice(0, start) + padBefore + block + value.slice(start);
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + padBefore.length + block.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const toolBtn =
    "p-1.5 rounded-[4px] text-text-muted hover:text-text-primary hover:bg-surface-hover transition-colors disabled:opacity-40";

  return (
    <div
      className={`rounded-[8px] border border-border-primary bg-surface-primary overflow-hidden ${className}`}
    >
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-1 px-2 py-1.5 border-b border-border-subtle bg-surface-secondary/50">
        <div className="flex flex-wrap items-center gap-0.5">
          <button
            type="button"
            disabled={disabled || preview}
            onClick={() => toggleLinePrefix("h1")}
            className={toolBtn}
            title="Heading 1"
          >
            <Heading1 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={disabled || preview}
            onClick={() => toggleLinePrefix("h2")}
            className={toolBtn}
            title="Heading 2"
          >
            <Heading2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={disabled || preview}
            onClick={() => toggleLinePrefix("h3")}
            className={toolBtn}
            title="Heading 3"
          >
            <Heading3 className="w-3.5 h-3.5" />
          </button>
          <div className="w-[1px] h-3.5 bg-border-subtle mx-1" />
          <button
            type="button"
            disabled={disabled || preview}
            onClick={() => toggleInlineWrap("**", "bold")}
            className={toolBtn}
            title="Bold"
          >
            <Bold className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={disabled || preview}
            onClick={() => toggleInlineWrap("*", "italic")}
            className={toolBtn}
            title="Italic"
          >
            <Italic className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={disabled || preview}
            onClick={() => toggleInlineWrap("~~", "strikethrough")}
            className={toolBtn}
            title="Strikethrough"
          >
            <Strikethrough className="w-3.5 h-3.5" />
          </button>
          <div className="w-[1px] h-3.5 bg-border-subtle mx-1" />
          <button
            type="button"
            disabled={disabled || preview}
            onClick={() => toggleInlineWrap("`", "code")}
            className={toolBtn}
            title="Inline Code"
          >
            <Code className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={disabled || preview}
            onClick={insertCodeBlock}
            className={toolBtn}
            title="Code Block"
          >
            <FileCode2 className="w-3.5 h-3.5" />
          </button>
          <div className="w-[1px] h-3.5 bg-border-subtle mx-1" />
          <button
            type="button"
            disabled={disabled || preview}
            onClick={() => toggleLinePrefix("ul")}
            className={toolBtn}
            title="Bullet List"
          >
            <List className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={disabled || preview}
            onClick={() => toggleLinePrefix("ol")}
            className={toolBtn}
            title="Numbered List"
          >
            <ListOrdered className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={disabled || preview}
            onClick={() => toggleLinePrefix("task")}
            className={toolBtn}
            title="Task Checklist"
          >
            <ListChecks className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={disabled || preview}
            onClick={() => toggleLinePrefix("quote")}
            className={toolBtn}
            title="Blockquote"
          >
            <Quote className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={disabled || preview}
            onClick={insertLink}
            className={toolBtn}
            title="Insert Link"
          >
            <Link2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={disabled || preview}
            onClick={() => insertBlock("\n---\n")}
            className={toolBtn}
            title="Divider"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setPreview((p) => !p)}
          className="px-2 py-1 rounded-[4px] text-[11px] font-mono text-text-secondary hover:text-text-primary hover:bg-surface-hover flex items-center gap-1 transition-colors"
        >
          {preview ? (
            <>
              <Pencil className="w-3 h-3" />
              <span>Write</span>
            </>
          ) : (
            <>
              <Eye className="w-3 h-3" />
              <span>Preview</span>
            </>
          )}
        </button>
      </div>

      {/* Editor or Preview */}
      {preview ? (
        <div className="p-3" style={{ minHeight }}>
          <MarkdownViewer content={value} emptyFallback="Nothing to preview." />
        </div>
      ) : (
        <textarea
          ref={textareaRef}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          style={{ minHeight }}
          className="w-full p-3 bg-transparent text-xs text-text-primary placeholder:text-text-muted focus:outline-none resize-none overflow-hidden leading-relaxed font-sans"
        />
      )}
    </div>
  );
}
