import pytest
from fastapi import HTTPException

from src.services.discover_service import (
    _extract_candidate_links,
    _extract_json_array_from_text,
    _extract_json_ld_events,
    _normalize_tags,
    _parse_relative_deadline,
)
from src.services.ingestion_service import validate_public_url


def test_discover_ssrf_blocks_private_targets():
    for bad in [
        "http://127.0.0.1/hackathons",
        "http://localhost:8000/",
        "http://169.254.169.254/latest/meta-data/",
        "file:///etc/passwd",
    ]:
        with pytest.raises(HTTPException) as exc:
            validate_public_url(bad)
        assert exc.value.status_code == 400


def test_discover_normalize_tags_detects_domains():
    tags = _normalize_tags(
        ["ai", "custom-track"],
        "Autonomous Multi-Agent Web3 & Game Jam",
        "Build agentic AI workflows with React, Solidity, and Unity.",
    )
    assert "AI" in tags
    assert "Agentic AI" in tags
    assert "Web3" in tags
    assert "Game Dev" in tags
    assert "Web Dev" in tags
    assert "custom-track" in tags


def test_discover_extracts_json_ld_and_candidate_links():
    sample_html = """
    <html>
      <head>
        <script type="application/ld+json">
        {
          "@context": "https://schema.org",
          "@type": "ItemList",
          "itemListElement": [
            {
              "@type": "ListItem",
              "item": {
                "@type": "Event",
                "name": "Global Agentic AI Hackathon 2026",
                "url": "/hackathons/global-agentic-ai",
                "endDate": "2026-12-28T23:59:00Z",
                "organizer": {"@type": "Organization", "name": "Devpost"}
              }
            }
          ]
        }
        </script>
      </head>
      <body>
        <a href="/login">Login</a>
        <a href="/hackathons/web3-builders-cup">Web3 Builders Cup Hackathon</a>
      </body>
    </html>
    """
    json_ld = _extract_json_ld_events(sample_html, "https://devpost.com/")
    assert len(json_ld) == 1
    assert json_ld[0]["title"] == "Global Agentic AI Hackathon 2026"
    assert json_ld[0]["event_url"] == "https://devpost.com/hackathons/global-agentic-ai"
    assert json_ld[0]["organizer"] == "Devpost"

    links = _extract_candidate_links(sample_html, "https://devpost.com/")
    titles = [l["title"] for l in links]
    assert "Web3 Builders Cup Hackathon" in titles
    assert "Login" not in titles


def test_discover_relative_deadline_and_json_array_extraction():
    dl = _parse_relative_deadline("12 days left")
    assert dl is not None

    raw = """Here are the events:
    ```json
    [{"title": "AI Agents Hackathon", "event_url": "https://devpost.com/ai-agents"}]
    ```
    """
    parsed = _extract_json_array_from_text(raw)
    assert parsed is not None
    assert len(parsed) == 1
    assert parsed[0]["title"] == "AI Agents Hackathon"
