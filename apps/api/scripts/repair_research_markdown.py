"""
Safe repair script for Research papers containing legacy broken Markdown tables
(e.g. <p>| col | col |<br />|---|---|<br />...</p>).

Usage:
    apps/api/.venv/bin/python apps/api/scripts/repair_research_markdown.py --dry-run
    apps/api/.venv/bin/python apps/api/scripts/repair_research_markdown.py --apply
"""
from __future__ import annotations

import argparse
import asyncio
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

import asyncpg  # noqa: E402
from src.core.config import settings  # noqa: E402
from src.services.markdown_service import repair_broken_markdown_html  # noqa: E402


async def repair_researches(apply: bool = False, title_filter: str | None = None) -> dict:
    url = settings.DATABASE_URL.replace("postgresql+asyncpg://", "postgresql://")
    conn = await asyncpg.connect(url)
    try:
        if title_filter:
            rows = await conn.fetch(
                "SELECT id, title, pages FROM researches WHERE is_deleted = false AND title ILIKE $1",
                f"%{title_filter}%",
            )
        else:
            rows = await conn.fetch(
                "SELECT id, title, pages FROM researches WHERE is_deleted = false"
            )

        scanned = len(rows)
        affected_docs = 0
        repaired_pages = 0
        details: list[dict] = []

        for r in rows:
            raw_pages = r["pages"]
            pages = json.loads(raw_pages) if isinstance(raw_pages, str) else (raw_pages or [])
            doc_changed = False
            new_pages = []

            for p in pages:
                p_copy = dict(p)
                old_html = p_copy.get("html") or ""
                new_html, changed = repair_broken_markdown_html(old_html)
                if changed:
                    doc_changed = True
                    repaired_pages += 1
                    p_copy["html"] = new_html
                    details.append(
                        {
                            "research_id": str(r["id"]),
                            "title": r["title"],
                            "page_id": p_copy.get("id"),
                            "page_title": p_copy.get("title"),
                            "before_tables": old_html.count("<table"),
                            "after_tables": new_html.count("<table"),
                        }
                    )
                new_pages.append(p_copy)

            if doc_changed:
                affected_docs += 1
                if apply:
                    await conn.execute(
                        "UPDATE researches SET pages = $1::jsonb, updated_at = NOW() WHERE id = $2",
                        json.dumps(new_pages),
                        r["id"],
                    )

        return {
            "mode": "apply" if apply else "dry-run",
            "scanned": scanned,
            "affected_docs": affected_docs,
            "repaired_pages": repaired_pages,
            "details": details,
        }
    finally:
        await conn.close()


def main() -> None:
    parser = argparse.ArgumentParser(description="Repair broken Markdown tables in researches.pages")
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--dry-run", action="store_true", help="Inspect without modifying the database (default)")
    group.add_argument("--apply", action="store_true", help="Apply repairs to the database")
    parser.add_argument("--title", type=str, default=None, help="Optional title filter (ILIKE)")
    args = parser.parse_args()

    result = asyncio.run(repair_researches(apply=bool(args.apply), title_filter=args.title))
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
