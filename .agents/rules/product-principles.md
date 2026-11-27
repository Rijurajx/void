# Workspace Rule: Product Principles

## Mandatory Engineering & Operational Principles

1. **Explicit Grants, Zero Implicit Discovery**:
   - Workspace invitations grant zero automatic resource access. Members join with base role permissions (defaulting to zero resource read capabilities).
   - An invited member must never discover unrelated projects, tasks, or documents through search queries, API listings, relationship lookups, or file URLs.
2. **Traceable & Reversible Evolution**:
   - Every state mutation (status changes, field updates, task completion, branch merges) generates an immutable record in `audit_logs`.
   - Critical project specifications and documents store immutable materialized revision snapshots with SHA-256 content hashes.
3. **Operational vs. Specification Data Boundary**:
   - Real-time operational data (task status, assignees, checklists, presence, comments) is shared across the team and cannot be branched.
   - Specifications, architecture docs, pitch decks, and custom field values are version-controlled via Git-inspired branches and 3-way merges.
4. **Autonomous AI with Strict Human Verification**:
   - AI tools operate through strictly typed, capability-checked APIs.
   - AI ingestion extractions (deadlines, rules, tracks) are staged as proposals with visible diffs; zero data is written to canonical records without human approval.
   - Every extracted datum preserves source URL, snippet context, and verification confidence score.
5. **No Decorative Bloat**:
   - Features must solve genuine operational bottlenecks for multi-project engineers. Avoid superficial widgets, vanity statistics, and decorative gadgets.
