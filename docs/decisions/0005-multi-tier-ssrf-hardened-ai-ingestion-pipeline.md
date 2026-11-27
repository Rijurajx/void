# ADR 0005: Multi-Tier SSRF-Hardened AI Ingestion Pipeline

## Status
Accepted

## Context
The platform allows users to submit competition URLs to autonomously extract tracks, rules, deadlines, and criteria. Running a full headless browser on every request exhausts server memory and creates severe Server-Side Request Forgery (SSRF) vulnerabilities.

## Decision
We implement a **Multi-Tier Ingestion Pipeline with Hardened Pre-Flight Checks**:
1. Pre-flight SSRF Guard: Resolves DNS and blocks private RFC 1918, loopback, and cloud metadata IP ranges before opening network sockets.
2. Tier 1 (Fast HTTP): Fetches raw HTML via `httpx` and extracts structured text via `trafilatura` (low memory, <200ms).
3. Tier 2 (Headless Browser): Escalates to Playwright Chromium ONLY when Tier 1 detects client-side hydration / empty SPAs. Strict 10s timeout and 15MB payload cap.
4. Tier 3 (Manual Fallback): User file upload (PDF/Markdown) if external anti-bot challenges block automated fetch.
5. AI proposals require explicit human review before committing to the database.

## Consequences
- **Positive**: 90%+ lower server memory footprint. Rock-solid SSRF protection. Verifiable provenance for every extracted fact.
- **Negative**: Two scraping implementations to maintain in the ingestion service.
