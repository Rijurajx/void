"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Code,
  FilePlus2,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Quote,
  Redo2,
  Strikethrough,
  Table,
  Trash2,
  Underline,
  Undo2,
} from "lucide-react";
import { looksLikeMarkdown, markdownToHtml } from "@/lib/markdown-to-html";

export interface DocPage {
  id: string;
  title?: string;
  html: string;
}

interface GoogleDocsEditorProps {
  pages: DocPage[];
  editable: boolean;
  fullWidth?: boolean;
  onChange?: (pages: DocPage[]) => void;
}

function stripHtmlText(html: string): string {
  if (!html) return "";
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function EditablePageCanvas({
  page,
  pageIndex,
  totalPages,
  editable,
  fullWidth,
  onFocusPage,
  onUpdateHtml,
  onDeletePage,
}: {
  page: DocPage;
  pageIndex: number;
  totalPages: number;
  editable: boolean;
  fullWidth?: boolean;
  onFocusPage: () => void;
  onUpdateHtml: (html: string) => void;
  onDeletePage: () => void;
}) {
  const editorRef = useRef<HTMLDivElement>(null);

  // Sync external page html updates (and when toggling View -> Edit) without resetting cursor while typing
  useEffect(() => {
    if (!editable) return;
    const el = editorRef.current;
    if (!el) return;
    if (document.activeElement !== el && el.innerHTML !== page.html) {
      el.innerHTML = page.html || "<p></p>";
    }
  }, [page.html, editable]);

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    if (!editable) return;
    const plain = e.clipboardData.getData("text/plain");
    const htmlData = e.clipboardData.getData("text/html");

    // If plain text contains markdown (or no HTML), always auto-parse markdown -> rich HTML
    if (plain && (looksLikeMarkdown(plain) || !htmlData)) {
      e.preventDefault();
      const parsedHtml = looksLikeMarkdown(plain)
        ? markdownToHtml(plain)
        : plain
            .split(/\r?\n\r?\n/)
            .map((p) => `<p>${p.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\r?\n/g, "<br />")}</p>`)
            .join("");
      document.execCommand("insertHTML", false, parsedHtml);
      if (editorRef.current) {
        onUpdateHtml(editorRef.current.innerHTML);
      }
    }
  };

  const handleInput = () => {
    const el = editorRef.current;
    if (!el || !editable) return;

    // Live Google Docs-style markdown shortcuts on space/newline
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && sel.isCollapsed) {
      const node = sel.anchorNode;
      if (node && node.nodeType === Node.TEXT_NODE) {
        const text = node.textContent || "";
        const shortcuts: Array<{ re: RegExp; cmd: string; val?: string }> = [
          { re: /^###\u00A0|^\s*###\s$/, cmd: "formatBlock", val: "H3" },
          { re: /^##\u00A0|^\s*##\s$/, cmd: "formatBlock", val: "H2" },
          { re: /^#\u00A0|^\s*#\s$/, cmd: "formatBlock", val: "H1" },
          { re: /^>\u00A0|^\s*>\s$/, cmd: "formatBlock", val: "BLOCKQUOTE" },
          { re: /^[-*]\u00A0|^\s*[-*]\s$/, cmd: "insertUnorderedList" },
          { re: /^1\.\u00A0|^\s*1\.\s$/, cmd: "insertOrderedList" },
        ];
        for (const sc of shortcuts) {
          if (sc.re.test(text)) {
            node.textContent = "";
            document.execCommand(sc.cmd, false, sc.val);
            break;
          }
        }
        if (/^---$/.test(text.trim())) {
          node.textContent = "";
          document.execCommand("insertHTML", false, "<hr /><p><br /></p>");
        }
      }
    }

    onUpdateHtml(el.innerHTML);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!editable) return;
    if (e.key === "Tab") {
      e.preventDefault();
      document.execCommand("insertHTML", false, "&nbsp;&nbsp;&nbsp;&nbsp;");
      if (editorRef.current) onUpdateHtml(editorRef.current.innerHTML);
    }
  };

  return (
    <div
      className={`w-full ${
        fullWidth ? "" : "max-w-[816px] mx-auto"
      } rounded-[10px] border border-border-primary bg-[#0d0d0f] shadow-[0_12px_40px_rgba(0,0,0,0.45)] overflow-hidden`}
    >
      {/* Subtle Google Docs Page Header */}
      <div
        className={`${
          fullWidth ? "px-4 sm:px-10" : "px-5 sm:px-10"
        } py-2.5 border-b border-border-subtle/70 bg-surface-secondary/20 flex items-center justify-between text-[11px] font-mono text-text-muted`}
      >
        <span>
          Page {pageIndex + 1} of {totalPages}
        </span>
        {editable && totalPages > 1 && (
          <button
            type="button"
            onClick={onDeletePage}
            title="Remove this page"
            className="inline-flex items-center gap-1 text-text-muted hover:text-semantic-danger transition-colors"
          >
            <Trash2 className="w-3 h-3" />
            <span>Remove Page</span>
          </button>
        )}
      </div>

      {/* Document Sheet */}
      {editable ? (
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onFocus={onFocusPage}
          onPaste={handlePaste}
          onInput={handleInput}
          onKeyDown={handleKeyDown}
          data-placeholder="Start writing or paste Markdown here — headings, lists, code, tables, and links auto-format..."
          className="void-doc-canvas min-h-[540px] sm:min-h-[820px] px-6 py-8 sm:px-14 sm:py-12 outline-none text-[15px] leading-[1.75] text-text-primary selection:bg-white/20"
        />
      ) : (
        <div
          className={`void-doc-canvas min-h-[360px] sm:min-h-[680px] ${
            fullWidth ? "px-4 py-5 sm:px-10 sm:py-9" : "px-6 py-8 sm:px-14 sm:py-12"
          } text-[15px] leading-[1.75] text-text-primary`}
          dangerouslySetInnerHTML={{ __html: page.html || "<p></p>" }}
        />
      )}
    </div>
  );
}

export function GoogleDocsEditor({ pages, editable, fullWidth = false, onChange }: GoogleDocsEditorProps) {
  const [activePageIdx, setActivePageIdx] = useState(0);
  const [blockType, setBlockType] = useState("P");

  const exec = (cmd: string, value?: string) => {
    if (!editable) return;
    document.execCommand(cmd, false, value);
  };

  const insertInlineCode = () => {
    if (!editable) return;
    const sel = window.getSelection();
    const selectedText = sel?.toString() || "code";
    document.execCommand("insertHTML", false, `<code>${selectedText}</code>`);
  };

  const insertCodeBlock = () => {
    if (!editable) return;
    const sel = window.getSelection();
    const selectedText = sel?.toString() || "// code";
    document.execCommand("insertHTML", false, `<pre><code>${selectedText}</code></pre><p><br /></p>`);
  };

  const insertTable = () => {
    if (!editable) return;
    const html = `<table><thead><tr><th>Column 1</th><th>Column 2</th><th>Column 3</th></tr></thead><tbody><tr><td>Value</td><td>Value</td><td>Value</td></tr><tr><td>Value</td><td>Value</td><td>Value</td></tr></tbody></table><p><br /></p>`;
    document.execCommand("insertHTML", false, html);
  };

  const insertLink = () => {
    if (!editable) return;
    const url = window.prompt("Enter URL (https://...):");
    if (!url) return;
    const sel = window.getSelection();
    if (sel && sel.toString().length > 0) {
      document.execCommand("createLink", false, url);
    } else {
      document.execCommand(
        "insertHTML",
        false,
        `<a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>`
      );
    }
  };

  const addPage = () => {
    if (!editable || !onChange) return;
    const next: DocPage[] = [
      ...pages,
      {
        id: `page-${Date.now().toString(36)}`,
        title: `Page ${pages.length + 1}`,
        html: "<p></p>",
      },
    ];
    onChange(next);
    setActivePageIdx(next.length - 1);
  };

  const totalWords = pages.reduce((acc, p) => {
    const txt = stripHtmlText(p.html);
    return acc + (txt ? txt.split(/\s+/).length : 0);
  }, 0);

  return (
    <div className="space-y-4">
      {/* Shared Google Docs Canvas Typography Styles */}
      <style jsx global>{`
        .void-doc-canvas:empty:before {
          content: attr(data-placeholder);
          color: #6b6b73;
          pointer-events: none;
        }
        .void-doc-canvas h1 {
          font-size: 1.85rem;
          font-weight: 600;
          letter-spacing: -0.02em;
          line-height: 1.25;
          margin: 1.25rem 0 0.65rem;
          color: #f4f4f5;
        }
        .void-doc-canvas h2 {
          font-size: 1.4rem;
          font-weight: 600;
          letter-spacing: -0.015em;
          line-height: 1.3;
          margin: 1.1rem 0 0.5rem;
          color: #f4f4f5;
        }
        .void-doc-canvas h3 {
          font-size: 1.125rem;
          font-weight: 600;
          line-height: 1.35;
          margin: 0.9rem 0 0.4rem;
          color: #e4e4e7;
        }
        .void-doc-canvas h4 {
          font-size: 1rem;
          font-weight: 600;
          margin: 0.75rem 0 0.35rem;
          color: #d4d4d8;
        }
        .void-doc-canvas p {
          margin: 0 0 0.75rem;
          color: #d4d4d8;
        }
        .void-doc-canvas ul,
        .void-doc-canvas ol {
          margin: 0.5rem 0 0.85rem 1.4rem;
          color: #d4d4d8;
        }
        .void-doc-canvas ul {
          list-style-type: disc;
        }
        .void-doc-canvas ol {
          list-style-type: decimal;
        }
        .void-doc-canvas li {
          margin-bottom: 0.25rem;
        }
        .void-doc-canvas blockquote {
          border-left: 2px solid #52525b;
          padding: 0.25rem 0 0.25rem 1rem;
          margin: 0.75rem 0;
          color: #a1a1aa;
          font-style: italic;
        }
        .void-doc-canvas code {
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: 0.85em;
          background: #1c1c1f;
          border: 1px solid #27272a;
          padding: 0.1rem 0.35rem;
          border-radius: 4px;
          color: #f4f4f5;
        }
        .void-doc-canvas pre {
          background: #141416;
          border: 1px solid #27272a;
          border-radius: 8px;
          padding: 0.85rem 1rem;
          margin: 0.85rem 0;
          overflow-x: auto;
        }
        .void-doc-canvas pre code {
          background: transparent;
          border: none;
          padding: 0;
          font-size: 0.82rem;
          line-height: 1.55;
        }
        .void-doc-canvas table {
          width: 100%;
          border-collapse: collapse;
          margin: 0.9rem 0;
          font-size: 0.875rem;
        }
        .void-doc-canvas th,
        .void-doc-canvas td {
          border: 1px solid #27272a;
          padding: 0.5rem 0.75rem;
          text-align: left;
        }
        .void-doc-canvas th {
          background: #18181b;
          font-weight: 600;
          color: #f4f4f5;
        }
        .void-doc-canvas hr {
          border: none;
          border-top: 1px solid #27272a;
          margin: 1.25rem 0;
        }
        .void-doc-canvas a {
          color: #f4f4f5;
          text-decoration: underline;
          text-underline-offset: 3px;
        }
      `}</style>

      {/* Sticky Google Docs Formatting Toolbar */}
      {editable && (
        <div className="sticky top-12 md:top-0 z-30 max-w-[816px] mx-auto rounded-[10px] border border-border-primary bg-surface-primary/95 backdrop-blur-md px-2.5 py-2 flex flex-wrap items-center gap-1 shadow-lg">
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              exec("undo");
            }}
            title="Undo"
            className="p-1.5 rounded-[5px] text-text-muted hover:text-text-primary hover:bg-surface-hover"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              exec("redo");
            }}
            title="Redo"
            className="p-1.5 rounded-[5px] text-text-muted hover:text-text-primary hover:bg-surface-hover"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>

          <div className="h-4 w-[1px] bg-border-subtle mx-1" />

          <select
            value={blockType}
            onChange={(e) => {
              const val = e.target.value;
              setBlockType(val);
              exec("formatBlock", val);
            }}
            className="h-7 rounded-[5px] bg-surface-secondary border border-border-primary px-2 text-xs text-text-primary"
          >
            <option value="P">Normal text</option>
            <option value="H1">Heading 1</option>
            <option value="H2">Heading 2</option>
            <option value="H3">Heading 3</option>
            <option value="BLOCKQUOTE">Quote</option>
          </select>

          <div className="h-4 w-[1px] bg-border-subtle mx-1" />

          {[
            { icon: Bold, cmd: "bold", title: "Bold" },
            { icon: Italic, cmd: "italic", title: "Italic" },
            { icon: Underline, cmd: "underline", title: "Underline" },
            { icon: Strikethrough, cmd: "strikeThrough", title: "Strikethrough" },
          ].map((btn) => (
            <button
              key={btn.cmd}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                exec(btn.cmd);
              }}
              title={btn.title}
              className="p-1.5 rounded-[5px] text-text-muted hover:text-text-primary hover:bg-surface-hover"
            >
              <btn.icon className="w-3.5 h-3.5" />
            </button>
          ))}

          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              insertInlineCode();
            }}
            title="Inline code"
            className="p-1.5 rounded-[5px] text-text-muted hover:text-text-primary hover:bg-surface-hover"
          >
            <Code className="w-3.5 h-3.5" />
          </button>

          <div className="h-4 w-[1px] bg-border-subtle mx-1" />

          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              exec("justifyLeft");
            }}
            title="Align left"
            className="p-1.5 rounded-[5px] text-text-muted hover:text-text-primary hover:bg-surface-hover"
          >
            <AlignLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              exec("justifyCenter");
            }}
            title="Align center"
            className="p-1.5 rounded-[5px] text-text-muted hover:text-text-primary hover:bg-surface-hover"
          >
            <AlignCenter className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              exec("justifyRight");
            }}
            title="Align right"
            className="p-1.5 rounded-[5px] text-text-muted hover:text-text-primary hover:bg-surface-hover"
          >
            <AlignRight className="w-3.5 h-3.5" />
          </button>

          <div className="h-4 w-[1px] bg-border-subtle mx-1" />

          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              exec("insertUnorderedList");
            }}
            title="Bullet list"
            className="p-1.5 rounded-[5px] text-text-muted hover:text-text-primary hover:bg-surface-hover"
          >
            <List className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              exec("insertOrderedList");
            }}
            title="Numbered list"
            className="p-1.5 rounded-[5px] text-text-muted hover:text-text-primary hover:bg-surface-hover"
          >
            <ListOrdered className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              exec("formatBlock", "BLOCKQUOTE");
            }}
            title="Blockquote"
            className="p-1.5 rounded-[5px] text-text-muted hover:text-text-primary hover:bg-surface-hover"
          >
            <Quote className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              insertCodeBlock();
            }}
            title="Code block"
            className="px-2 py-1 rounded-[5px] text-[11px] font-mono text-text-muted hover:text-text-primary hover:bg-surface-hover"
          >
            {"</>"}
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              insertTable();
            }}
            title="Insert table"
            className="p-1.5 rounded-[5px] text-text-muted hover:text-text-primary hover:bg-surface-hover"
          >
            <Table className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              exec("insertHorizontalRule");
            }}
            title="Divider"
            className="p-1.5 rounded-[5px] text-text-muted hover:text-text-primary hover:bg-surface-hover"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              insertLink();
            }}
            title="Insert link"
            className="p-1.5 rounded-[5px] text-text-muted hover:text-text-primary hover:bg-surface-hover"
          >
            <Link2 className="w-3.5 h-3.5" />
          </button>

          <div className="ml-auto flex items-center gap-2 text-[11px] font-mono text-text-muted">
            <span className="hidden sm:inline">
              Pg {Math.min(activePageIdx + 1, pages.length)}/{pages.length} · {totalWords}w
            </span>
            <button
              type="button"
              onClick={addPage}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-[5px] border border-border-primary bg-surface-secondary hover:bg-surface-hover text-text-primary"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              <span>Page</span>
            </button>
          </div>
        </div>
      )}

      {/* Paginated Google Docs Canvas */}
      <div className="space-y-6">
        {pages.map((page, idx) => (
          <EditablePageCanvas
            key={page.id}
            page={page}
            pageIndex={idx}
            totalPages={pages.length}
            editable={editable}
            fullWidth={fullWidth}
            onFocusPage={() => setActivePageIdx(idx)}
            onUpdateHtml={(html) => {
              if (!onChange) return;
              const next = [...pages];
              next[idx] = { ...next[idx], html };
              onChange(next);
            }}
            onDeletePage={() => {
              if (!onChange || pages.length <= 1) return;
              onChange(pages.filter((_, i) => i !== idx));
            }}
          />
        ))}
      </div>

      {editable && (
        <div className="max-w-[816px] mx-auto flex justify-center">
          <button
            type="button"
            onClick={addPage}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-dashed border-border-primary text-xs font-mono text-text-muted hover:text-text-primary hover:border-border-strong transition-colors"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            <span>Add New Page</span>
          </button>
        </div>
      )}
    </div>
  );
}
