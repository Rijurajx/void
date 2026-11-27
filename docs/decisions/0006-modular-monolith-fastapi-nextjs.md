# ADR 0006: Modular Monolith with FastAPI and Next.js

## Status
Accepted

## Context
We evaluated application architecture choices:
1. Distributed Microservices (Auth service, Task service, Ingestion service, Project service).
2. Pure Next.js Fullstack (Next.js API routes with Prisma/Drizzle).
3. Modular Monolith: Next.js 15 App Router Frontend + FastAPI Python 3.12 Backend + PostgreSQL.

## Decision
We adopt a **Modular Monolith (Next.js 15 + FastAPI + PostgreSQL)**:
- Next.js 15 provides world-class UI capabilities, React 19 concurrent features, and server-side rendering for fast initial load.
- FastAPI provides high-performance async Python, native Pydantic v2 validation, automatic OpenAPI 3.1 contract generation, and direct access to Python's AI, web scraping, and document processing libraries.
- Clear internal module boundaries (`auth`, `projects`, `tasks`, `competitions`, `version_control`, `scheduler`) preserve future microservice extractability without premature distributed systems complexity.

## Consequences
- **Positive**: Low deployment cost (single container or small VPS), fast developer velocity, unified type safety via OpenAPI code generation, best-in-class Python AI ecosystem.
- **Negative**: Requires managing two language runtimes (TypeScript and Python) within the monorepo.
