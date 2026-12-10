import assert from "node:assert/strict";
import {
  htmlToMarkdown,
  looksLikeMarkdown,
  markdownToHtml,
  sanitizeHtml,
} from "../src/lib/markdown-to-html.ts";

// 1. GFM Table with alignment + inline formatting
const tableMd = `| Factor | Center | Levels |
|:---|:---:|---:|
| Moisturizers | mid | 4 |
| **Total** | *sum* | **123** |`;

const tableHtml = markdownToHtml(tableMd);
assert.ok(tableHtml.includes("<table>"), "Should render <table>");
assert.ok(tableHtml.includes("<thead>"), "Should render <thead>");
assert.ok(tableHtml.includes("<tbody>"), "Should render <tbody>");
assert.ok(tableHtml.includes('style="text-align:left"'), "Left alignment");
assert.ok(tableHtml.includes('style="text-align:center"'), "Center alignment");
assert.ok(tableHtml.includes('style="text-align:right"'), "Right alignment");
assert.ok(tableHtml.includes("<strong>Total</strong>"), "Bold cell");
assert.ok(!tableHtml.includes("<p>| Factor"), "Must not wrap table in <p>");

// 2. Round-trip HTML -> Markdown export preserves table structure
const exportedMd = htmlToMarkdown(tableHtml);
assert.ok(exportedMd.includes("| Factor | Center | Levels |"), "Exported table header");
assert.ok(exportedMd.includes("| **Total** | *sum* | **123** |"), "Exported table row");

// 3. Task lists, nested lists, strikethrough, code blocks, mermaid, math, footnotes, images, unicode
const fullMd = `# H1
## H2

~~strike~~ and \`code\` and — → 🧪

- [x] Done
- [ ] Todo
  - [x] Nested

> Quote

Inline $E=mc^2$ and \\(a+b\\).

$$
x^2 + y^2 = z^2
$$

Footnote[^1]

[^1]: Footnote text

![Alt](https://example.com/a.png)

\`\`\`mermaid
graph TD
  A --> B
\`\`\`
`;

const fullHtml = markdownToHtml(fullMd);
assert.ok(fullHtml.includes("<h1>H1</h1>"));
assert.ok(fullHtml.includes("<del>strike</del>"));
assert.ok(fullHtml.includes('type="checkbox"'));
assert.ok(fullHtml.includes("math-inline"));
assert.ok(fullHtml.includes("math-display"));
assert.ok(fullHtml.includes("language-mermaid"));
assert.ok(fullHtml.includes('src="https://example.com/a.png"'));
assert.ok(fullHtml.includes("Footnote text"));
assert.ok(fullHtml.includes("— → 🧪"));

// 4. XSS Sanitization
const xss = `<script>alert(1)</script><p>Safe</p><img src="x" onerror="alert(1)">`;
const sanitized = sanitizeHtml(xss);
assert.ok(!sanitized.includes("<script>"));
assert.ok(!sanitized.includes("onerror"));
assert.ok(sanitized.includes("<p>Safe</p>"));

// 5. looksLikeMarkdown
assert.equal(looksLikeMarkdown("| a | b |\n|---|---|\n| 1 | 2 |"), true);
assert.equal(looksLikeMarkdown("Just a plain sentence."), false);

console.log("ALL FRONTEND MARKDOWN PIPELINE TESTS PASSED");
