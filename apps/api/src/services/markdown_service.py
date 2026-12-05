import html
import re


def _format_inline(raw: str) -> str:
    out = html.escape(raw, quote=True)
    out = re.sub(r"`([^`]+)`", r"<code>\1</code>", out)
    out = re.sub(
        r"\[([^\]]+)\]\((https?://[^\s)]+)\)",
        r'<a href="\2" target="_blank" rel="noopener noreferrer">\1</a>',
        out,
    )
    out = re.sub(r"\*\*\*([^*]+)\*\*\*", r"<strong><em>\1</em></strong>", out)
    out = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", out)
    out = re.sub(r"__([^_]+)__", r"<strong>\1</strong>", out)
    out = re.sub(r"~~([^~]+)~~", r"<s>\1</s>", out)
    out = re.sub(r"(^|[^*])\*([^*\n]+)\*(?!\*)", r"\1<em>\2</em>", out)
    return out


def markdown_to_html(markdown: str) -> str:
    """Convert Markdown into clean semantic HTML for Research document pages."""
    lines = markdown.replace("\r\n", "\n").split("\n")
    blocks: list[str] = []
    i = 0
    n = len(lines)

    while i < n:
        line = lines[i]
        trimmed = line.strip()
        if not trimmed:
            i += 1
            continue

        if trimmed.startswith("```"):
            code_lines: list[str] = []
            i += 1
            while i < n and not lines[i].strip().startswith("```"):
                code_lines.append(html.escape(lines[i], quote=True))
                i += 1
            i += 1
            blocks.append(f"<pre><code>{chr(10).join(code_lines)}</code></pre>")
            continue

        if re.match(r"^(-{3,}|_{3,}|\*{3,})$", trimmed):
            blocks.append("<hr />")
            i += 1
            continue

        hm = re.match(r"^(#{1,4})\s+(.*)$", trimmed)
        if hm:
            lvl = len(hm.group(1))
            blocks.append(f"<h{lvl}>{_format_inline(hm.group(2))}</h{lvl}>")
            i += 1
            continue

        if trimmed.startswith(">"):
            q_lines: list[str] = []
            while i < n and lines[i].strip().startswith(">"):
                q_lines.append(_format_inline(re.sub(r"^>\s?", "", lines[i].strip())))
                i += 1
            blocks.append(f"<blockquote><p>{'<br />'.join(q_lines)}</p></blockquote>")
            continue

        if re.match(r"^[-*+]\s+", trimmed):
            items: list[str] = []
            while i < n and re.match(r"^[-*+]\s+", lines[i].strip()):
                item_txt = re.sub(r"^[-*+]\s+", "", lines[i].strip())
                items.append(f"<li>{_format_inline(item_txt)}</li>")
                i += 1
            blocks.append(f"<ul>{''.join(items)}</ul>")
            continue

        if re.match(r"^\d+\.\s+", trimmed):
            items = []
            while i < n and re.match(r"^\d+\.\s+", lines[i].strip()):
                item_txt = re.sub(r"^\d+\.\s+", "", lines[i].strip())
                items.append(f"<li>{_format_inline(item_txt)}</li>")
                i += 1
            blocks.append(f"<ol>{''.join(items)}</ol>")
            continue

        para_lines: list[str] = []
        while (
            i < n
            and lines[i].strip() != ""
            and not re.match(r"^(#{1,4}\s+|```|[-*+]\s+|\d+\.\s+|>\s+|-{3,}$|_{3,}$|\*{3,}$)", lines[i].strip())
        ):
            para_lines.append(_format_inline(lines[i].strip()))
            i += 1
        blocks.append(f"<p>{'<br />'.join(para_lines)}</p>")

    return "".join(blocks) or "<p></p>"
