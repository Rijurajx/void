---
name: project-architecture
description: >-
  Enforces system architecture, database schema integrity, API contracts, and concurrency policies.
  Activate whenever modifying backend models, database migrations, API routes, or core services.
---

# Project Architecture Skill

This skill governs backend engineering, relational schema design, and service boundaries.

## Mandatory Architectural Guardrails

1. **Relational Schema Integrity**:
   - All primary keys must use UUIDv7.
   - Foreign keys must have explicit cascade rules (`ON DELETE CASCADE` or `SET NULL`).
   - Concurrency-safe operations (branch merges) must use PostgreSQL advisory locks (`pg_advisory_xact_lock`).
2. **Hybrid Relational Custom Fields**:
   - Definitions live in `custom_field_definitions`.
   - Values are denormalized in `custom_field_values` JSONB with GIN indexing.
   - Entity references must write to `entity_relationships` to preserve foreign key constraints.
3. **Zero-Redis Job Queue**:
   - Background jobs must be written to `scheduled_jobs` in the same database transaction as the entity mutation.
   - Dequeuing uses `SELECT ... FOR UPDATE SKIP LOCKED`.
4. **API Design**:
   - Follow `/api/v1` RESTful conventions.
   - Strict Pydantic v2 schemas for all payloads and responses.
