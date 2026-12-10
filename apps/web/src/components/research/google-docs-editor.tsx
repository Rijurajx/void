"use client";

import React, { useEffect, useRef, useState } from "react";
import { Editor, EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import UnderlineExtension from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import { Table as TiptapTable } from "@tiptap/extension-table";
import TableRow from "@tiptap/extension-table-row";
import TableHeader from "@tiptap/extension-table-header";
import TableCell from "@tiptap/extension-table-cell";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import LinkExtension from "@tiptap/extension-link";
import ImageExtension from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Check,
  Code,
  Columns3,
  Copy,
  Download,
  FilePlus2,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListChecks,
  ListOrdered,
  Minus,
  Quote,
  Redo2,
  Rows3,
  Strikethrough,
  Table,
  Trash2,
  Underline,
  Undo2,
} from "lucide-react";
import {
  htmlToMarkdown,
  looksLikeMarkdown,
  markdownToHtml,
  sanitizeHtml,
} from "@/lib/markdown-to-html";
import { enhanceMarkdownContainer } from "@/lib/render-rich-markdown";

export interface DocPage {
  id: string;
  title?: string;
  html: string;
  markdown?: string;
}

interface GoogleDocsEditorProps {
  pages: DocPage[];
  editable: boolean;
  fullWidth?: boolean;
  onChange?: (pages: DocPage[]) => void;
}

const VoidTableCell = TableCell.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      textAlign: {
        default: null,
        parseHTML: (element) =>
          element.style.textAlign || element.getAttribute("align") || null,
        renderHTML: (attributes) => {
          if (!attributes.textAlign) return {};
          return { style: `text-align:${attributes.textAlign}` };
        },
      },
    };
  },
});

const VoidTableHeader = TableHeader.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      textAlign: {
        default: null,
        parseHTML: (element) =>
          element.style.textAlign || element.getAttribute("align") || null,
        renderHTML: (attributes) => {
          if (!attributes.textAlign) return {};
          return { style: `text-align:${attributes.textAlign}` };
        },
      },
    };
  },
});

const VoidTaskList = TaskList.extend({
  parseHTML() {
    return [
      { tag: 'ul[data-type="taskList"]', priority: 51 },
      { tag: "ul.contains-task-list", priority: 50 },
    ];
  },
});

const VoidTaskItem = TaskItem.extend({
  parseHTML() {
    return [
      { tag: 'li[data-type="taskItem"]', priority: 51 },
      {
        tag: "li.task-list-item",
        priority: 50,
        getAttrs: (node) => {
          const el = node as HTMLElement;
          const cb = el.querySelector('input[type="checkbox"]') as HTMLInputElement | null;
          return { checked: Boolean(cb?.checked || cb?.hasAttribute("checked")) };
        },
      },
    ];
  },
});

function stripHtmlText(html: string): string {
  if (!html) return "";
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function TiptapPageEditor({
  page,
  onFocusEditor,
  onUpdateHtml,
}: {
  page: DocPage;
  onFocusEditor: (editor: Editor) => void;
  onUpdateHtml: (html: string) => void;
}) {
  const onUpdateRef = useRef(onUpdateHtml);
  onUpdateRef.current = onUpdateHtml;
  const onFocusRef = useRef(onFocusEditor);
  onFocusRef.current = onFocusEditor;

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4, 5, 6] },
      }),
      UnderlineExtension,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      TiptapTable.configure({ resizable: false }),
      TableRow,
      VoidTableHeader,
      VoidTableCell,
      VoidTaskList,
      VoidTaskItem.configure({ nested: true }),
      LinkExtension.configure({
        openOnClick: false,
        HTMLAttributes: { target: "_blank", rel: "noopener noreferrer" },
      }),
      ImageExtension,
      Placeholder.configure({
        placeholder:
          "Start writing or paste Markdown here — headings, GFM tables, task lists, code, math, and links auto-format...",
      }),
    ],
    content: sanitizeHtml(page.html || "<p></p>"),
    editorProps: {
      attributes: {
        class:
          "void-doc-canvas min-h-[540px] sm:min-h-[820px] px-6 py-8 sm:px-14 sm:py-12 outline-none text-[15px] leading-[1.75] text-text-primary selection:bg-white/20",
      },
      handlePaste: (view, event) => {
        const plain = event.clipboardData?.getData("text/plain") || "";
        const htmlData = event.clipboardData?.getData("text/html") || "";
        if (plain && (looksLikeMarkdown(plain) || !htmlData)) {
          event.preventDefault();
          const parsedHtml = looksLikeMarkdown(plain)
            ? markdownToHtml(plain)
            : plain
                .split(/\r?\n\r?\n/)
                .map(
                  (p) =>
                    `<p>${p
                      .replace(/&/g, "&amp;")
                      .replace(/</g, "&lt;")
                      .replace(/>/g, "&gt;")
                      .replace(/\r?\n/g, "<br />")}</p>`
                )
                .join("");
          if (editor) {
            editor.commands.insertContent(parsedHtml);
          } else {
            view.dispatch(view.state.tr.insertText(plain));
          }
          return true;
        }
        return false;
      },
    },
    onFocus: ({ editor: ed }) => {
      onFocusRef.current(ed);
    },
    onUpdate: ({ editor: ed }) => {
      onUpdateRef.current(ed.getHTML());
    },
  });

  // Sync external updates (e.g. initial load / reload) when editor is not focused
  useEffect(() => {
    if (!editor || editor.isFocused) return;
    const sanitized = sanitizeHtml(page.html || "<p></p>");
    if (editor.getHTML() !== sanitized) {
      editor.commands.setContent(sanitized, { emitUpdate: false });
    }
  }, [editor, page.html]);

  return <EditorContent editor={editor} />;
}

function ReadOnlyPageCanvas({
  html,
  fullWidth,
}: {
  html: string;
  fullWidth?: boolean;
}) {
  const viewRef = useRef<HTMLDivElement>(null);
  const safeHtml = sanitizeHtml(html || "<p></p>");

  useEffect(() => {
    enhanceMarkdownContainer(viewRef.current);
  }, [safeHtml]);

  return (
    <div
      ref={viewRef}
      className={`void-doc-canvas min-h-[360px] sm:min-h-[680px] ${
        fullWidth ? "px-4 py-5 sm:px-10 sm:py-9" : "px-6 py-8 sm:px-14 sm:py-12"
      } text-[15px] leading-[1.75] text-text-primary`}
      dangerouslySetInnerHTML={{ __html: safeHtml }}
    />
  );
}

function EditablePageCanvas({
  page,
  pageIndex,
  totalPages,
  editable,
  fullWidth,
  onFocusEditor,
  onUpdateHtml,
  onDeletePage,
}: {
  page: DocPage;
  pageIndex: number;
  totalPages: number;
  editable: boolean;
  fullWidth?: boolean;
  onFocusEditor: (editor: Editor) => void;
  onUpdateHtml: (html: string) => void;
  onDeletePage: () => void;
}) {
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
          {page.title ? `${page.title} · ` : ""}Page {pageIndex + 1} of {totalPages}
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
        <TiptapPageEditor
          page={page}
          onFocusEditor={onFocusEditor}
          onUpdateHtml={onUpdateHtml}
        />
      ) : (
        <ReadOnlyPageCanvas html={page.html} fullWidth={fullWidth} />
      )}
    </div>
  );
}

export function GoogleDocsEditor({
  pages,
  editable,
  fullWidth = false,
  onChange,
}: GoogleDocsEditorProps) {
  const [activePageIdx, setActivePageIdx] = useState(0);
  const [activeEditor, setActiveEditor] = useState<Editor | null>(null);
  const [copiedMd, setCopiedMd] = useState(false);

  const getBlockType = (): string => {
    if (!activeEditor) return "P";
    if (activeEditor.isActive("heading", { level: 1 })) return "H1";
    if (activeEditor.isActive("heading", { level: 2 })) return "H2";
    if (activeEditor.isActive("heading", { level: 3 })) return "H3";
    if (activeEditor.isActive("heading", { level: 4 })) return "H4";
    if (activeEditor.isActive("blockquote")) return "BLOCKQUOTE";
    return "P";
  };

  const setBlockType = (val: string) => {
    if (!activeEditor) return;
    const chain = activeEditor.chain().focus();
    if (val === "P") chain.setParagraph().run();
    else if (val === "H1") chain.setHeading({ level: 1 }).run();
    else if (val === "H2") chain.setHeading({ level: 2 }).run();
    else if (val === "H3") chain.setHeading({ level: 3 }).run();
    else if (val === "H4") chain.setHeading({ level: 4 }).run();
    else if (val === "BLOCKQUOTE") chain.toggleBlockquote().run();
  };

  const insertLink = () => {
    if (!activeEditor) return;
    const prevUrl = activeEditor.getAttributes("link").href || "";
    const url = window.prompt("Enter URL (https://...):", prevUrl);
    if (url === null) return;
    if (url.trim() === "") {
      activeEditor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    activeEditor.chain().focus().extendMarkRange("link").setLink({ href: url.trim() }).run();
  };

  const insertImage = () => {
    if (!activeEditor) return;
    const url = window.prompt("Enter Image URL (https://...):");
    if (!url || !url.trim()) return;
    activeEditor.chain().focus().setImage({ src: url.trim() }).run();
  };

  const exportMarkdownText = () =>
    pages
      .map((p, idx) => {
        const md = htmlToMarkdown(p.html || "");
        return pages.length > 1 ? `<!-- Page ${idx + 1}: ${p.title || `Page ${idx + 1}`} -->\n\n${md}` : md;
      })
      .join("\n\n---\n\n");

  const copyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(exportMarkdownText());
      setCopiedMd(true);
      setTimeout(() => setCopiedMd(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const downloadMarkdown = () => {
    const blob = new Blob([exportMarkdownText()], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "research-document.md";
    a.click();
    URL.revokeObjectURL(url);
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

  const inTable = Boolean(activeEditor?.isActive("table"));

  return (
    <div className="space-y-4">
      {/* Shared Google Docs Canvas Typography Styles */}
      <style jsx global>{`
        .void-doc-canvas .is-editor-empty:first-child::before {
          content: attr(data-placeholder);
          float: left;
          color: #6b6b73;
          pointer-events: none;
          height: 0;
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
        .void-doc-canvas h4,
        .void-doc-canvas h5,
        .void-doc-canvas h6 {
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
        .void-doc-canvas ul ul,
        .void-doc-canvas ol ul {
          list-style-type: circle;
          margin: 0.25rem 0 0.25rem 1.25rem;
        }
        .void-doc-canvas li {
          margin-bottom: 0.25rem;
        }
        .void-doc-canvas li > p {
          margin-bottom: 0.2rem;
        }
        .void-doc-canvas ul[data-type="taskList"],
        .void-doc-canvas ul.contains-task-list {
          list-style: none;
          margin-left: 0.2rem;
          padding-left: 0;
        }
        .void-doc-canvas ul[data-type="taskList"] li,
        .void-doc-canvas li.task-list-item {
          display: flex;
          align-items: flex-start;
          gap: 0.5rem;
        }
        .void-doc-canvas ul[data-type="taskList"] li > label,
        .void-doc-canvas li.task-list-item > input[type="checkbox"] {
          margin-top: 0.35rem;
          flex-shrink: 0;
          accent-color: #f4f4f5;
        }
        .void-doc-canvas ul[data-type="taskList"] li > div {
          flex: 1;
          min-width: 0;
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
          color: #e4e4e7;
        }
        .void-doc-canvas table {
          width: 100%;
          border-collapse: collapse;
          margin: 0.9rem 0;
          font-size: 0.875rem;
          display: table;
        }
        .void-doc-canvas th,
        .void-doc-canvas td {
          border: 1px solid #27272a;
          padding: 0.5rem 0.75rem;
          vertical-align: top;
        }
        .void-doc-canvas th {
          background: #18181b;
          font-weight: 600;
          color: #f4f4f5;
        }
        .void-doc-canvas th p,
        .void-doc-canvas td p {
          margin: 0;
        }
        .void-doc-canvas td.selectedCell,
        .void-doc-canvas th.selectedCell {
          background: rgba(255, 255, 255, 0.06);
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
        .void-doc-canvas img {
          max-width: 100%;
          height: auto;
          border-radius: 8px;
          border: 1px solid #27272a;
          margin: 0.75rem 0;
        }
        .void-doc-canvas .footnotes {
          margin-top: 2rem;
          padding-top: 1rem;
          border-top: 1px solid #27272a;
          font-size: 0.82rem;
          color: #a1a1aa;
        }
        .void-doc-canvas .void-math-block,
        .void-doc-canvas div.math.block {
          margin: 1rem 0;
          overflow-x: auto;
          text-align: center;
        }
        /* Monochromatic syntax highlighting */
        .void-doc-canvas .hljs-keyword,
        .void-doc-canvas .hljs-selector-tag,
        .void-doc-canvas .hljs-built_in {
          color: #f4f4f5;
          font-weight: 600;
        }
        .void-doc-canvas .hljs-string,
        .void-doc-canvas .hljs-attr,
        .void-doc-canvas .hljs-attribute {
          color: #d4d4d8;
        }
        .void-doc-canvas .hljs-comment,
        .void-doc-canvas .hljs-quote {
          color: #71717a;
          font-style: italic;
        }
        .void-doc-canvas .hljs-number,
        .void-doc-canvas .hljs-literal,
        .void-doc-canvas .hljs-title,
        .void-doc-canvas .hljs-section {
          color: #e4e4e7;
        }
      `}</style>

      {/* Sticky Google Docs Formatting Toolbar */}
      {editable && (
        <div className="sticky top-12 md:top-0 z-30 max-w-[816px] mx-auto rounded-[10px] border border-border-primary bg-surface-primary/95 backdrop-blur-md px-2.5 py-2 flex flex-wrap items-center gap-1 shadow-lg">
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              activeEditor?.chain().focus().undo().run();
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
              activeEditor?.chain().focus().redo().run();
            }}
            title="Redo"
            className="p-1.5 rounded-[5px] text-text-muted hover:text-text-primary hover:bg-surface-hover"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>

          <div className="h-4 w-[1px] bg-border-subtle mx-1" />

          <select
            value={getBlockType()}
            onChange={(e) => setBlockType(e.target.value)}
            className="h-7 rounded-[5px] bg-surface-secondary border border-border-primary px-2 text-xs text-text-primary"
          >
            <option value="P">Normal text</option>
            <option value="H1">Heading 1</option>
            <option value="H2">Heading 2</option>
            <option value="H3">Heading 3</option>
            <option value="H4">Heading 4</option>
            <option value="BLOCKQUOTE">Quote</option>
          </select>

          <div className="h-4 w-[1px] bg-border-subtle mx-1" />

          {[
            { icon: Bold, active: "bold", run: () => activeEditor?.chain().focus().toggleBold().run(), title: "Bold" },
            { icon: Italic, active: "italic", run: () => activeEditor?.chain().focus().toggleItalic().run(), title: "Italic" },
            { icon: Underline, active: "underline", run: () => activeEditor?.chain().focus().toggleUnderline().run(), title: "Underline" },
            { icon: Strikethrough, active: "strike", run: () => activeEditor?.chain().focus().toggleStrike().run(), title: "Strikethrough" },
            { icon: Code, active: "code", run: () => activeEditor?.chain().focus().toggleCode().run(), title: "Inline code" },
          ].map((btn) => (
            <button
              key={btn.active}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                btn.run();
              }}
              title={btn.title}
              className={`p-1.5 rounded-[5px] transition-colors ${
                activeEditor?.isActive(btn.active)
                  ? "bg-surface-hover text-text-primary"
                  : "text-text-muted hover:text-text-primary hover:bg-surface-hover"
              }`}
            >
              <btn.icon className="w-3.5 h-3.5" />
            </button>
          ))}

          <div className="h-4 w-[1px] bg-border-subtle mx-1" />

          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              activeEditor?.chain().focus().setTextAlign("left").run();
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
              activeEditor?.chain().focus().setTextAlign("center").run();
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
              activeEditor?.chain().focus().setTextAlign("right").run();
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
              activeEditor?.chain().focus().toggleBulletList().run();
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
              activeEditor?.chain().focus().toggleOrderedList().run();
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
              activeEditor?.chain().focus().toggleTaskList().run();
            }}
            title="Task checklist"
            className="p-1.5 rounded-[5px] text-text-muted hover:text-text-primary hover:bg-surface-hover"
          >
            <ListChecks className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              activeEditor?.chain().focus().toggleBlockquote().run();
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
              activeEditor?.chain().focus().toggleCodeBlock().run();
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
              activeEditor
                ?.chain()
                .focus()
                .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                .run();
            }}
            title="Insert table"
            className="p-1.5 rounded-[5px] text-text-muted hover:text-text-primary hover:bg-surface-hover"
          >
            <Table className="w-3.5 h-3.5" />
          </button>
          {inTable && (
            <>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  activeEditor?.chain().focus().addRowAfter().run();
                }}
                title="Add table row"
                className="px-1.5 py-1 rounded-[5px] text-[10px] font-mono text-text-secondary hover:text-text-primary hover:bg-surface-hover inline-flex items-center gap-0.5"
              >
                <Rows3 className="w-3 h-3" />+
              </button>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  activeEditor?.chain().focus().addColumnAfter().run();
                }}
                title="Add table column"
                className="px-1.5 py-1 rounded-[5px] text-[10px] font-mono text-text-secondary hover:text-text-primary hover:bg-surface-hover inline-flex items-center gap-0.5"
              >
                <Columns3 className="w-3 h-3" />+
              </button>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  activeEditor?.chain().focus().deleteTable().run();
                }}
                title="Delete table"
                className="p-1.5 rounded-[5px] text-text-muted hover:text-semantic-danger hover:bg-surface-hover"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </>
          )}
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              activeEditor?.chain().focus().setHorizontalRule().run();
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
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              insertImage();
            }}
            title="Insert image"
            className="p-1.5 rounded-[5px] text-text-muted hover:text-text-primary hover:bg-surface-hover"
          >
            <ImageIcon className="w-3.5 h-3.5" />
          </button>

          <div className="ml-auto flex items-center gap-1.5 text-[11px] font-mono text-text-muted">
            <span className="hidden sm:inline">
              Pg {Math.min(activePageIdx + 1, pages.length)}/{pages.length} · {totalWords}w
            </span>
            <button
              type="button"
              onClick={copyMarkdown}
              title="Copy as Markdown"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-[5px] border border-border-primary bg-surface-secondary hover:bg-surface-hover text-text-secondary hover:text-text-primary"
            >
              {copiedMd ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              <span className="hidden sm:inline">{copiedMd ? "Copied" : ".md"}</span>
            </button>
            <button
              type="button"
              onClick={downloadMarkdown}
              title="Export Markdown (.md)"
              className="p-1.5 rounded-[5px] border border-border-primary bg-surface-secondary hover:bg-surface-hover text-text-secondary hover:text-text-primary"
            >
              <Download className="w-3 h-3" />
            </button>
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
            onFocusEditor={(ed) => {
              setActivePageIdx(idx);
              setActiveEditor(ed);
            }}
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
