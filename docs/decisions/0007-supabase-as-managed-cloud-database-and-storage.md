# ADR 0007: Supabase as Managed Cloud PostgreSQL & Storage Provider

## Status
Accepted

## Context
VOID requires a PostgreSQL 16+ database with relational integrity, JSONB GIN indexing, Full-Text search, and transactional job queuing. To allow real-world multi-member collaboration from day one without requiring the user to run 24/7 home servers, port-forwarding, or complex DevOps, we evaluated database deployment options:
1. Pure local Docker PostgreSQL: $0, but unreachable by external collaborators without custom network tunneling.
2. Self-managed VPS PostgreSQL: High operational maintenance, manual backup configurations.
3. Supabase as Managed Cloud PostgreSQL & Storage Provider: Managed high-availability PostgreSQL 16 in the cloud, S3-compatible Supabase Storage, and built-in connection pooling, while maintaining our standalone FastAPI backend for all core business logic and security enforcement.

## Decision
We adopt **Supabase as Managed Cloud PostgreSQL & Storage Provider**:
- **Database**: Supabase provisions and hosts the PostgreSQL 16 database. Our FastAPI backend connects via standard async connection pooling (`postgresql+asyncpg://...`).
- **Application Logic**: FastAPI retains 100% of the application domain logic, CapBAC capability resolution, private member authentication, AI hackathon ingestion, and Git-inspired 3-way branching.
- **Object Storage**: Supabase Storage (S3-compatible) stores uploaded assets, project logos, and frozen competition snapshots.
- **Portability**: Because FastAPI uses standard SQLAlchemy 2.0 Async and Alembic migrations, there is zero proprietary lock-in; the database can be pointed to any generic PostgreSQL host by changing `DATABASE_URL`.

## Consequences
- **Positive**: Team members can access the platform online 24/7 from anywhere. Zero database ops, automated backups, and instant cloud readiness.
- **Negative**: Requires setting up a free project on supabase.com and configuring the standard database connection string in `.env`.
