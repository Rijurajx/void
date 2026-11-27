<div align="center">

# void

**Personal Project, Task, Knowledge, Competition & Collaboration Operating System**

[![Next.js 15](https://img.shields.io/badge/Frontend-Next.js%2015-black?style=flat&logo=next.js)](https://nextjs.org)
[![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688?style=flat&logo=fastapi)](https://fastapi.tiangolo.com)
[![PostgreSQL](https://img.shields.io/badge/Database-Supabase%20Postgres-336791?style=flat&logo=postgresql)](https://supabase.com)
[![Tailwind CSS](https://img.shields.io/badge/Styling-Tailwind%20CSS-38B2AC?style=flat&logo=tailwind-css)](https://tailwindcss.com)

*A unified, production-grade operating system designed to manage an individual's entire professional, technical, entrepreneurial, and competitive development lifecycle with selective, zero-leakage collaboration.*

</div>

---

## ✦ System Overview

Modern technical builders and competitive hackers face extreme cognitive fragmentation across task trackers, spreadsheets, wikis, and hackathon platforms. **void** unifies these domains into a single source of truth with strict capability-based authorization boundaries and Linear-grade visual craftsmanship.

- **First-Class Project Management**: Structured DAG task dependencies (`blocks`, `depends_on`), milestones, and mathematical progress calculation strategies.
- **Hackathons & Competitions**: Multi-phase competition rounds, tracks, problem statements, and immutable frozen submission snapshots.
- **Autonomous AI Ingestion**: SSRF-hardened multi-tier scraper extracting judging rubrics, tracks, and deadlines into staged human-reviewed proposals with verified source provenance.
- **Git-Inspired Collaboration**: Three-way structured diffs (Base vs. Main vs. Branch), reviewer approvals, and concurrency-safe atomic merges (`pg_advisory_xact_lock`).
- **Two-Tier Identity**: Standard OAuth/Email accounts + Workspace-Scoped Private Identities provisioned by owners for isolated collaboration with zero cross-tenant discovery.

---

## ✦ Monochromatic Visual Identity

Inspired by the precision, restraint, and tactile feedback of **[Linear](https://linear.app)**:
- **Surface Luminance**: Built on an ultra-calibrated dark foundation (`#080809` canvas, `#101011` panels, `#171718` elevated surfaces).
- **Hairline Precision**: 1px neutral borders (`#272729`) with top specular lighting highlights (`inset 0 1px 0 0 rgba(255, 255, 255, 0.08)`).
- **Typographic Rigor**: Tight display tracking (`-0.035em`) with tabular numerals (`tabular-nums`) for zero-jitter data streaming.
- **Strict Anti-AI-Slop**: Zero rainbow gradients, zero colored icon pills, zero floating blur blobs, zero generic card walls.

---

## ✦ Architecture & Technology Stack

```
void/
├── apps/
│   ├── web/                         # Next.js 15 (React 19, TypeScript, Tailwind, Radix UI, TanStack Query)
│   └── api/                         # FastAPI (Python 3.12+, SQLAlchemy 2.0 Async, Pydantic v2, Alembic)
├── packages/
│   └── contracts/                   # Shared TypeScript data transfer contracts
├── docs/                            # Canonical Architecture & Design Documentation
│   ├── product/                     # Product vision & requirements
│   ├── design/                      # Design system, tokens, anti-slop checklist
│   ├── architecture/                # Database schema, system topology, API specs
│   ├── security/                    # CapBAC authorization, threat models
│   ├── features/                    # Branching, AI ingestion, custom fields
│   ├── decisions/                   # Architecture Decision Records (ADRs 0001–0007)
│   └── state/                       # Feature matrix & roadmap
└── .agents/                         # Custom Antigravity skills & rules
```

---

## ✦ Quick Start

### 1. Prerequisites
- **Node.js**: v20+ (v24 recommended)
- **pnpm**: v9+
- **Python**: 3.12+
- **PostgreSQL**: Supabase cloud instance (or standard local Postgres 16)

### 2. Environment Configuration
Copy the template and configure your Supabase database credentials:
```bash
cp .env.example .env
```

### 3. Install Dependencies
```bash
make install
```

### 4. Apply Database Migrations
```bash
make migrate
```

### 5. Start Development
Run both frontend and backend concurrently:
```bash
make dev
```
- **Web App**: `http://localhost:3000`
- **FastAPI OpenAPI Docs**: `http://localhost:8000/docs`

---

## ✦ Architecture Decision Records (ADRs)

All foundational engineering choices are documented in [`docs/decisions/`](./docs/decisions/):
- **ADR 0001**: Hybrid Relational Custom Properties (JSONB + GIN + Junctions)
- **ADR 0002**: Unified Identity Substrate for Standard and Private Members
- **ADR 0003**: Block-Level Branching & Three-Way Merging
- **ADR 0004**: PostgreSQL-Backed Transactional Job Scheduling
- **ADR 0005**: Multi-Tier SSRF-Hardened AI Ingestion Pipeline
- **ADR 0006**: Modular Monolith with FastAPI and Next.js
- **ADR 0007**: Supabase as Managed Cloud PostgreSQL & Storage Provider

---

## ✦ License

Proprietary / Private — Built by Riju Raj.
