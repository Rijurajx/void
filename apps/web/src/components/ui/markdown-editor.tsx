"use client";

import React, { useEffect, useRef, useState } from "react";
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

function renderInline(text: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  const regex =
    /(\[([^\]]+)\]\((https?:\/\/[^\s)]+|mailto:[^\s)]+)\)|`([^`]+)`|\*\*\*([^*]+)\*\*\*|\*\*([\s\S]+?)\*\*|~~([\s\S]+?)~~|\*([^*]+)\*)/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      tokens.push(text.slice(lastIdx, match.index));
    }
    if (match[2] && match[3]) {
      tokens.push(
        <a
          key={`lnk-${keyIdx++}`}
          href={match[3]}
          target="_blank"
          rel="noopener noreferrer"
          className="underline text-text-primary hover:text-text-secondary"
        >
          {match[2]}
        </a>
      );
    } else if (match[4]) {
      tokens.push(
        <code
          key={`code-${keyIdx++}`}
          className="px-1 py-0.5 rounded bg-surface-secondary border border-border-subtle font-mono text-[11px] text-text-primary"
        >
          {match[4]}
        </code>
      );
    } else if (match[5]) {
      tokens.push(
        <strong key={`bi-${keyIdx++}`} className="font-semibold text-text-primary">
          <em className="italic">{renderInline(match[5])}</em>
        </strong>
      );
    } else if (match[6]) {
      tokens.push(
        <strong key={`b-${keyIdx++}`} className="font-semibold text-text-primary">
          {renderInline(match[6])}
        </strong>
      );
    } else if (match[7]) {
      tokens.push(
        <del key={`del-${keyIdx++}`} className="line-through text-text-muted">
          {renderInline(match[7])}
        </del>
      );
    } else if (match[8]) {
      tokens.push(
        <em key={`em-${keyIdx++}`} className="italic text-text-secondary">
          {renderInline(match[8])}
        </em>
      );
    }
    lastIdx = regex.lastIndex;
  }

  if (lastIdx < text.length) {
    tokens.push(text.slice(lastIdx));
  }
  return tokens;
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
  if (!content || !content.trim()) {
    return <p className={`text-xs text-text-muted italic ${className}`}>{emptyFallback}</p>;
  }

  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    if (line.trim().startsWith("```")) {
      const lang = line.trim().slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // skip closing fence
      blocks.push(
        <pre
          key={`pre-${i}`}
          className="p-3 rounded-[6px] bg-canvas border border-border-subtle overflow-x-auto text-[11px] font-mono text-text-primary"
        >
          {lang && (
            <div className="text-[10px] text-text-muted uppercase mb-1.5 select-none">{lang}</div>
          )}
          <code>{codeLines.join("\n")}</code>
        </pre>
      );
      continue;
    }

    // Horizontal rule
    if (/^(\s*[-*_]\s*){3,}$/.test(line)) {
      blocks.push(<hr key={`hr-${i}`} className="border-border-subtle my-2" />);
      i++;
      continue;
    }

    // Headings
    if (line.startsWith("### ")) {
      blocks.push(
        <h3 key={`h3-${i}`} className="text-xs font-semibold text-text-primary pt-1">
          {renderInline(line.slice(4))}
        </h3>
      );
      i++;
      continue;
    }
    if (line.startsWith("## ")) {
      blocks.push(
        <h2 key={`h2-${i}`} className="text-sm font-semibold text-text-primary pt-1.5">
          {renderInline(line.slice(3))}
        </h2>
      );
      i++;
      continue;
    }
    if (line.startsWith("# ")) {
      blocks.push(
        <h1 key={`h1-${i}`} className="text-base font-semibold text-text-primary pt-2">
          {renderInline(line.slice(2))}
        </h1>
      );
      i++;
      continue;
    }

    // Blockquote
    if (line.startsWith("> ")) {
      blocks.push(
        <blockquote
          key={`bq-${i}`}
          className="pl-3 border-l-2 border-border-strong text-xs text-text-secondary italic"
        >
          {renderInline(line.slice(2))}
        </blockquote>
      );
      i++;
      continue;
    }

    // Task checklist or bullet list
    if (/^\s*[-*]\s+/.test(line)) {
      const listItems: React.ReactNode[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        const raw = lines[i].replace(/^\s*[-*]\s+/, "");
        const taskChecked = /^\[[xX]\]\s+/.test(raw);
        const taskUnchecked = /^\[\s\]\s+/.test(raw);
        if (taskChecked || taskUnchecked) {
          listItems.push(
            <li key={`li-${i}`} className="flex items-start gap-2 list-none">
              <span
                className={`mt-0.5 w-3.5 h-3.5 rounded-[3px] border flex items-center justify-center text-[9px] font-mono flex-shrink-0 ${
                  taskChecked
                    ? "bg-text-primary text-canvas border-text-primary"
                    : "border-border-strong text-transparent"
                }`}
              >
                ✓
              </span>
              <span className={taskChecked ? "line-through text-text-muted" : ""}>
                {renderInline(raw.slice(4))}
              </span>
            </li>
          );
        } else {
          listItems.push(<li key={`li-${i}`}>{renderInline(raw)}</li>);
        }
        i++;
      }
      blocks.push(
        <ul key={`ul-${i}`} className="list-disc list-inside space-y-1 text-xs text-text-secondary">
          {listItems}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const listItems: React.ReactNode[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        const raw = lines[i].replace(/^\s*\d+\.\s+/, "");
        listItems.push(<li key={`oli-${i}`}>{renderInline(raw)}</li>);
        i++;
      }
      blocks.push(
        <ol
          key={`ol-${i}`}
          className="list-decimal list-inside space-y-1 text-xs text-text-secondary"
        >
          {listItems}
        </ol>
      );
      continue;
    }

    // Empty line
    if (!line.trim()) {
      i++;
      continue;
    }

    // Paragraph
    blocks.push(
      <p key={`p-${i}`} className="text-xs text-text-secondary leading-relaxed">
        {renderInline(line)}
      </p>
    );
    i++;
  }

  return <div className={`space-y-2 ${className}`}>{blocks}</div>;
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
