import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkRehype from "remark-rehype";
import rehypeHighlight from "rehype-highlight";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import rehypeStringify from "rehype-stringify";
import DOMPurify from "dompurify";
import TurndownService from "turndown";
// @ts-expect-error turndown-plugin-gfm does not ship TypeScript declarations
import { gfm as turndownGfm } from "turndown-plugin-gfm";

const VOID_SANITIZE_SCHEMA = {
  ...defaultSchema,
  tagNames: [
    ...(defaultSchema.tagNames || []),
    "table",
    "thead",
    "tbody",
    "tfoot",
    "tr",
    "th",
    "td",
    "colgroup",
    "col",
    "del",
    "s",
    "ins",
    "mark",
    "u",
    "sub",
    "sup",
    "section",
    "input",
    "label",
    "div",
    "span",
  ],
  attributes: {
    ...defaultSchema.attributes,
    "*": [...(defaultSchema.attributes?.["*"] || []), "className", "id"],
    a: ["href", "title", "target", "rel"],
    img: ["src", "alt", "title", "width", "height"],
    th: ["style", "align", "colSpan", "rowSpan"],
    td: ["style", "align", "colSpan", "rowSpan"],
    col: ["span", "style"],
    ul: ["className", "dataType"],
    ol: ["start", "className"],
    li: ["className", "dataType", "dataChecked"],
    input: ["type", "checked", "disabled", "className"],
    span: ["className", "dataLatex", "dataType"],
    div: ["className", "dataLatex", "dataType", "dataMermaid"],
    code: ["className"],
    pre: ["className"],
    p: ["style"],
    h1: ["style"],
    h2: ["style"],
    h3: ["style"],
    h4: ["style"],
    h5: ["style"],
    h6: ["style"],
  },
  protocols: {
    href: ["http", "https", "mailto"],
    src: ["http", "https"],
  },
};

function normalizeLatexDelimiters(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const out: string[] = [];
  let inFence = false;
  let fenceChar = "";

  for (const line of lines) {
    const trimmed = line.replace(/^\s+/, "");
    if (trimmed.startsWith("```") || trimmed.startsWith("~~~")) {
      const ch = trimmed.slice(0, 3);
      if (!inFence) {
        inFence = true;
        fenceChar = ch;
      } else if (ch === fenceChar) {
        inFence = false;
        fenceChar = "";
      }
      out.push(line);
      continue;
    }

    if (inFence) {
      out.push(line);
      continue;
    }

    const parts = line.split(/(`+[^`]*`+)/);
    for (let i = 0; i < parts.length; i += 2) {
      let seg = parts[i];
      seg = seg.replace(/\\\[(.+?)\\\]/g, (_, expr) => `$$${expr}$$`);
      seg = seg.replace(/\\\((.+?)\\\)/g, (_, expr) => `$${expr}$`);
      if (seg.trim() === "\\[" || seg.trim() === "\\]") {
        seg = "$$";
      }
      parts[i] = seg;
    }
    out.push(parts.join(""));
  }

  return out.join("\n");
}

const markdownProcessor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkMath)
  .use(remarkRehype, { allowDangerousHtml: false })
  .use(rehypeHighlight, {
    detect: false,
    ignoreMissing: true,
    plainText: ["mermaid", "text", "txt", "plaintext"],
  })
  .use(rehypeSanitize, VOID_SANITIZE_SCHEMA)
  .use(rehypeStringify);

/**
 * Convert CommonMark + GFM + Math Markdown into sanitized semantic HTML.
 */
export function markdownToHtml(markdown: string): string {
  if (!markdown || !markdown.trim()) return "<p></p>";
  try {
    const normalized = normalizeLatexDelimiters(markdown);
    const file = markdownProcessor.processSync(normalized);
    let html = String(file).trim();
    // Convert align="left|center|right" to style="text-align:..." for consistent editor & CSS rendering
    html = html.replace(
      /<(th|td)([^>]*?)\s+align="(left|center|right|justify)"([^>]*)>/gi,
      (_m, tag, before, align, after) => `<${tag}${before} style="text-align:${align.toLowerCase()}"${after}>`
    );
    return html || "<p></p>";
  } catch {
    const escaped = markdown
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    return `<p>${escaped.replace(/\r?\n/g, "<br />")}</p>`;
  }
}

/**
 * Sanitize arbitrary HTML (e.g., loaded from DB or pasted) safely without XSS.
 */
export function sanitizeHtml(rawHtml: string): string {
  if (!rawHtml || !rawHtml.trim()) return "<p></p>";
  if (typeof window === "undefined") {
    return rawHtml
      .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
      .replace(/\son\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");
  }
  const clean = DOMPurify.sanitize(rawHtml, {
    ALLOWED_TAGS: [
      "p", "br", "h1", "h2", "h3", "h4", "h5", "h6",
      "strong", "b", "em", "i", "u", "s", "del", "ins", "mark",
      "code", "pre", "blockquote", "ul", "ol", "li", "input", "label",
      "table", "thead", "tbody", "tfoot", "tr", "th", "td", "colgroup", "col",
      "hr", "a", "img", "div", "span", "sup", "sub", "section",
    ],
    ALLOWED_ATTR: [
      "class", "id", "href", "title", "target", "rel",
      "src", "alt", "width", "height", "style", "align",
      "colspan", "rowspan", "span", "start",
      "type", "checked", "disabled",
      "data-type", "data-checked", "data-latex", "data-mermaid",
    ],
    ALLOW_DATA_ATTR: false,
  });
  return clean || "<p></p>";
}

let turndownInstance: TurndownService | null = null;

function getTurndown(): TurndownService {
  if (turndownInstance) return turndownInstance;
  const td = new TurndownService({
    headingStyle: "atx",
    codeBlockStyle: "fenced",
    bulletListMarker: "-",
    emDelimiter: "*",
    strongDelimiter: "**",
  });
  td.use(turndownGfm);

  // Preserve Tiptap task list items as `- [x]` / `- [ ]`
  td.addRule("tiptapTaskItem", {
    filter: (node) =>
      node.nodeName === "LI" &&
      (node.getAttribute("data-type") === "taskItem" ||
        node.classList.contains("task-list-item")),
    replacement: (content, node) => {
      const el = node as HTMLElement;
      const checkbox = el.querySelector('input[type="checkbox"]') as HTMLInputElement | null;
      const checked =
        el.getAttribute("data-checked") === "true" || Boolean(checkbox?.checked);
      const cleaned = content.replace(/^\s*\n+/, "").replace(/\n+\s*$/, "").replace(/\n/g, "\n  ");
      return `- [${checked ? "x" : " "}] ${cleaned}\n`;
    },
  });

  // Preserve math blocks & inline math if data-latex or .math is present
  td.addRule("mathInline", {
    filter: (node) =>
      node.nodeName === "SPAN" &&
      (node.classList.contains("math-inline") ||
        (node.classList.contains("math") && node.classList.contains("inline"))),
    replacement: (content, node) => {
      const latex = (node as HTMLElement).getAttribute("data-latex") || content;
      return `$${latex.trim()}$`;
    },
  });

  td.addRule("mathBlock", {
    filter: (node) =>
      node.nodeName === "DIV" &&
      (node.classList.contains("math-display") ||
        (node.classList.contains("math") && node.classList.contains("block"))),
    replacement: (content, node) => {
      const latex = (node as HTMLElement).getAttribute("data-latex") || content;
      return `\n$$\n${latex.trim()}\n$$\n`;
    },
  });

  turndownInstance = td;
  return td;
}

/**
 * Convert Research HTML back to clean GFM Markdown for export.
 */
export function htmlToMarkdown(html: string): string {
  if (!html || !html.trim()) return "";
  try {
    return getTurndown().turndown(html).trim();
  } catch {
    return html.replace(/<[^>]+>/g, "").trim();
  }
}

export function looksLikeMarkdown(text: string): boolean {
  if (!text) return false;
  return (
    /(^|\n)\s*(#{1,6}\s+|[-*+]\s+(\[[ xX]\]\s+)?|\d+\.\s+|>\s+|```|~~~|---+|___+|\|.*\|)/m.test(
      text
    ) ||
    /\*\*[^*]+\*\*|~~[^~]+~~|`[^`]+`|\[[^\]]+\]\(https?:\/\/|\$\$[\s\S]+?\$\$/m.test(
      text
    )
  );
}
