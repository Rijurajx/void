# ADR 0004: PostgreSQL-Backed Transactional Job Scheduling

## Status
Accepted

## Context
The platform requires asynchronous background execution for reminders, AI scraping, deadline intelligence sweeps, and notifications. Standard Python architectures introduce Celery + Redis + Celery Beat. For solo developers and early-stage deployments, maintaining a Redis cluster introduces unnecessary operational cost and dual-system transactional failure modes.

## Decision
We adopt a **PostgreSQL-Backed Transactional Queue** (`scheduled_jobs` table using `FOR UPDATE SKIP LOCKED`):
- Enqueueing jobs happens inside the exact same database transaction as the business operation, providing 100% ACID consistency.
- Async workers poll or use PostgreSQL `LISTEN / NOTIFY` to dequeue jobs with zero Redis dependency.
- The worker interface is defined as an abstract `JobQueue` protocol, allowing seamless swapping to Redis/Celery if throughput exceeds 5,000 jobs/sec in the future.

## Consequences
- **Positive**: Zero extra infrastructure costs. Zero risk of orphan jobs if a database transaction rolls back. Guaranteed durability across restarts.
- **Negative**: Adds polling overhead on PostgreSQL, mitigated by indexing and composite status/timestamp indices.
