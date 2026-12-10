from __future__ import annotations

import html as html_lib
import re
from typing import Optional

import nh3
from markdown_it import MarkdownIt
from mdit_py_plugins.dollarmath import dollarmath_plugin
from mdit_py_plugins.footnote import footnote_plugin
from mdit_py_plugins.tasklists import tasklists_plugin

_MD_PARSER = (
    MarkdownIt("gfm-like", {"html": False, "linkify": False, "typographer": False})
    .use(tasklists_plugin, enabled=True)
    .use(footnote_plugin)
    .use(
        dollarmath_plugin,
        allow_space=True,
        allow_digits=True,
        double_inline=True,
        allow_labels=True,
    )
)

_ALLOWED_TAGS: set[str] = {
    "p",
    "br",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "strong",
    "b",
    "em",
    "i",
    "u",
    "s",
    "del",
    "ins",
    "mark",
    "code",
    "pre",
    "blockquote",
    "ul",
    "ol",
    "li",
    "input",
    "label",
    "table",
    "thead",
    "tbody",
    "tfoot",
    "tr",
    "th",
    "td",
    "colgroup",
    "col",
    "hr",
    "a",
    "img",
    "div",
    "span",
    "sup",
    "sub",
    "section",
}

_ALLOWED_ATTRIBUTES: dict[str, set[str]] = {
    "*": {"class", "id"},
    "a": {"href", "title", "target"},
    "img": {"src", "alt", "title", "width", "height"},
    "th": {"style", "align", "colspan", "rowspan"},
    "td": {"style", "align", "colspan", "rowspan"},
    "col": {"span", "style"},
    "ul": {"data-type"},
    "ol": {"start"},
    "li": {"data-type", "data-checked"},
    "input": {"type", "checked", "disabled"},
    "span": {"data-latex", "data-type"},
    "div": {"data-latex", "data-type", "data-mermaid"},
    "code": {"class"},
    "pre": {"class"},
    "p": {"style"},
    "h1": {"style"},
    "h2": {"style"},
    "h3": {"style"},
    "h4": {"style"},
    "h5": {"style"},
    "h6": {"style"},
}

_SAFE_TEXT_ALIGN_RE = re.compile(r"^text-align\s*:\s*(left|center|right|justify)\s*;?$", re.IGNORECASE)


def _attribute_filter(tag: str, attr: str, value: str) -> Optional[str]:
    if attr == "style":
        m = _SAFE_TEXT_ALIGN_RE.match(value.strip())
        if m:
            return f"text-align:{m.group(1).lower()}"
        return None
    if attr == "type" and tag == "input":
        return "checkbox" if value.lower() == "checkbox" else None
    if tag == "a" and attr == "href":
        v = value.strip()
        if v.startswith("#") or v.startswith("/") or re.match(r"^(https?|mailto):", v, re.IGNORECASE):
            return v
        return None
    if tag == "img" and attr == "src":
        v = value.strip()
        if v.startswith("/") or re.match(r"^https?://", v, re.IGNORECASE) or re.match(
            r"^data:image/(png|jpe?g|gif|webp);base64,", v, re.IGNORECASE
        ):
            return v
        return None
    return value


def sanitize_html(raw_html: str) -> str:
    """Sanitize HTML while preserving all semantic Markdown/editor elements."""
    if not raw_html or not raw_html.strip():
        return "<p></p>"
    cleaned = nh3.clean(
        raw_html,
        tags=_ALLOWED_TAGS,
        attributes=_ALLOWED_ATTRIBUTES,
        attribute_filter=_attribute_filter,
        url_schemes={"http", "https", "mailto"},
        link_rel="noopener noreferrer",
        strip_comments=True,
    )
    return cleaned.strip() or "<p></p>"


def _normalize_latex_delimiters(markdown: str) -> str:
    """Convert \\[...\\] and \\(...\\) outside code fences/inline code to $$...$$ and $...$."""
    lines = markdown.replace("\r\n", "\n").split("\n")
    out_lines: list[str] = []
    in_fence = False
    fence_char = ""

    for line in lines:
        stripped = line.lstrip()
        if stripped.startswith("```") or stripped.startswith("~~~"):
            ch = stripped[:3]
            if not in_fence:
                in_fence = True
                fence_char = ch
            elif ch == fence_char:
                in_fence = False
                fence_char = ""
            out_lines.append(line)
            continue

        if in_fence:
            out_lines.append(line)
            continue

        # Replace \[...\] and \(...\) outside backtick spans on this line
        parts = re.split(r"(`+[^`]*`+)", line)
        for idx in range(0, len(parts), 2):
            seg = parts[idx]
            seg = re.sub(r"\\\[(.+?)\\\]", r"$$\1$$", seg)
            seg = re.sub(r"\\\((.+?)\\\)", r"$\1$", seg)
            if seg.strip() == r"\[":
                seg = "$$"
            elif seg.strip() == r"\]":
                seg = "$$"
            parts[idx] = seg
        out_lines.append("".join(parts))

    return "\n".join(out_lines)


def markdown_to_html(markdown: str) -> str:
    """Convert CommonMark + GFM + Math + Footnotes Markdown into sanitized semantic HTML."""
    if not markdown or not markdown.strip():
        return "<p></p>"
    normalized = _normalize_latex_delimiters(markdown.replace("\r\n", "\n"))
    rendered = _MD_PARSER.render(normalized)
    return sanitize_html(rendered)


_PIPE_SEP_RE = re.compile(r"^\s*\|?(?:\s*:?-{2,}:?\s*\|)+\s*(?::?-{2,}:?\s*\|?)?\s*$")
_P_BLOCK_RE = re.compile(r"<p>(.*?)</p>", re.DOTALL | re.IGNORECASE)
_BR_SPLIT_RE = re.compile(r"<br\s*/?>|\n", re.IGNORECASE)


def _split_pipe_cells(row_line: str) -> list[str]:
    s = row_line.strip()
    if s.startswith("|"):
        s = s[1:]
    if s.endswith("|"):
        s = s[:-1]
    # Split on unescaped pipes
    cells: list[str] = []
    buf: list[str] = []
    i = 0
    while i < len(s):
        if s[i] == "\\" and i + 1 < len(s) and s[i + 1] == "|":
            buf.append("|")
            i += 2
            continue
        if s[i] == "|":
            cells.append("".join(buf).strip())
            buf = []
            i += 1
            continue
        buf.append(s[i])
        i += 1
    cells.append("".join(buf).strip())
    return cells


def _parse_alignments(sep_line: str) -> list[Optional[str]]:
    cells = _split_pipe_cells(sep_line)
    aligns: list[Optional[str]] = []
    for c in cells:
        c = c.strip()
        left = c.startswith(":")
        right = c.endswith(":")
        if left and right:
            aligns.append("center")
        elif right:
            aligns.append("right")
        elif left:
            aligns.append("left")
        else:
            aligns.append(None)
    return aligns


def _is_pipe_row(line: str) -> bool:
    s = line.strip()
    return s.startswith("|") and "|" in s[1:]


def _build_table_html(header_line: str, sep_line: str, body_lines: list[str]) -> str:
    headers = _split_pipe_cells(header_line)
    aligns = _parse_alignments(sep_line)
    col_count = max(len(headers), len(aligns))

    def _style_attr(idx: int) -> str:
        if idx < len(aligns) and aligns[idx]:
            return f' style="text-align:{aligns[idx]}"'
        return ""

    ths = []
    for idx in range(col_count):
        cell_html = headers[idx] if idx < len(headers) else ""
        ths.append(f"<th{_style_attr(idx)}>{cell_html}</th>")

    trs = []
    for b_line in body_lines:
        cells = _split_pipe_cells(b_line)
        tds = []
        for idx in range(col_count):
            cell_html = cells[idx] if idx < len(cells) else ""
            tds.append(f"<td{_style_attr(idx)}>{cell_html}</td>")
        trs.append(f"<tr>{''.join(tds)}</tr>")

    return f"<table><thead><tr>{''.join(ths)}</tr></thead><tbody>{''.join(trs)}</tbody></table>"


def repair_broken_markdown_html(raw_html: str) -> tuple[str, bool]:
    """
    Detect and repair <p>| col1 | col2 |<br />|---|---|<br />...</p> blocks
    produced by the legacy parser, converting them into semantic <table> HTML
    while preserving all surrounding content, formatting, and inline HTML.
    """
    if not raw_html or "|" not in raw_html:
        return raw_html, False

    changed = False

    def _replace_p(match: re.Match[str]) -> str:
        nonlocal changed
        inner = match.group(1)
        if "|" not in inner:
            return match.group(0)

        lines = [ln.strip() for ln in _BR_SPLIT_RE.split(inner)]
        # Quick check: does this <p> contain a separator row?
        has_sep = any(_PIPE_SEP_RE.match(html_lib.unescape(ln)) for ln in lines if "|" in ln)
        if not has_sep:
            return match.group(0)

        rebuilt: list[str] = []
        plain_buf: list[str] = []
        i = 0
        n = len(lines)

        def _flush_plain() -> None:
            nonempty = [x for x in plain_buf if x]
            if nonempty:
                rebuilt.append(f"<p>{'<br />'.join(nonempty)}</p>")
            plain_buf.clear()

        while i < n:
            cur = lines[i]
            if (
                i + 1 < n
                and _is_pipe_row(cur)
                and _PIPE_SEP_RE.match(html_lib.unescape(lines[i + 1]))
            ):
                _flush_plain()
                header = cur
                sep = lines[i + 1]
                i += 2
                body: list[str] = []
                while i < n and _is_pipe_row(lines[i]):
                    body.append(lines[i])
                    i += 1
                rebuilt.append(_build_table_html(header, sep, body))
                changed = True
                continue
            plain_buf.append(cur)
            i += 1

        _flush_plain()
        return "".join(rebuilt) if rebuilt else match.group(0)

    repaired = _P_BLOCK_RE.sub(_replace_p, raw_html)
    if changed:
        repaired = sanitize_html(repaired)
    return repaired, changed
