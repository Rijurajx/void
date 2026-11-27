# ADR 0003: Git-Inspired Block-Level Branching & Three-Way Merging

## Status
Accepted

## Context
Collaborators need to independently iterate on project specifications, architecture documents, and pitch content without prematurely mutating canonical versions. We evaluated:
1. Physical database cloning: Duplicating all project tables upon branch creation.
2. Direct Git repository embedding: Initializing a bare Git repository per project on disk.
3. Materialized snapshots with block-level content hashes: Database-managed revision DAG where documents are decomposed into content-hashed block trees.

## Decision
We adopt **Materialized Snapshots with Block-Level Content Hashes**:
- Real-time operational data (task completion, assignees, comments, presence) is shared and excluded from branching.
- Branchable specifications store immutable `revisions` containing a materialized snapshot of structured fields and Tiptap block nodes.
- Unmodified blocks share stable UUIDs and SHA-256 hashes.
- Merges execute via a structured three-way comparison (Base $B$, Current Main $M$, Branch Head $H$) protected by PostgreSQL transaction-level advisory locks (`pg_advisory_xact_lock`).

## Consequences
- **Positive**: Concurrency-safe, deterministic three-way diffs and conflict detection. High query performance without file system disk I/O.
- **Negative**: Document blocks must enforce strict stable node IDs during client-side editing.
