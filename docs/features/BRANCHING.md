# GIT-INSPIRED VERSION CONTROL & MERGING SPECIFICATION — VOID

## 1. Concept & Scope: Operational vs. Branchable Data

To prevent collaboration chaos while maintaining real-time operational efficiency, VOID establishes a strict architectural boundary:

```
┌────────────────────────────────────────────────────────────────────────┐
│                        DATA DOMAIN SEPARATION                          │
├────────────────────────────────────┬───────────────────────────────────┤
│    OPERATIONAL DATA (SHARED)       │    BRANCHABLE DATA (VERSIONED)    │
├────────────────────────────────────┼───────────────────────────────────┤
│ • Task completion & status         │ • Project executive summary       │
│ • Task assignees & effort logs     │ • Technical architecture specs    │
│ • Checklists & real-time comments  │ • Problem statement formulations  │
│ • Notification & calendar events   │ • Pitch deck & presentation notes │
│ • Workspace permissions & members  │ • Dynamic custom schemas & values │
│                                    │ • Milestone deliverables & criteria│
│ Rule: Real-time broadcast (SSE)    │ Rule: Git-inspired branch & merge │
└────────────────────────────────────┴───────────────────────────────────┘
```

Tasks and real-time operational updates cannot be branched, avoiding circular dependency deadlocks and split-brain team coordination. Specifications, architectures, and narrative content are fully branchable.

---

## 2. Revision Tree Architecture

```mermaid
gitGraph
   commit id: "R1: Project Inception"
   commit id: "R2: Architecture Draft"
   branch dev-branch
   checkout dev-branch
   commit id: "R3: Add Microservice Spec"
   commit id: "R4: Add Data Flow Diagram"
   checkout main
   commit id: "R5: Update Pitch Deck"
   merge dev-branch id: "R6: Merge MR #1 (Three-Way Merge)"
```

### 2.1 Revision Storage Model
- Every revision stores a **Materialized Snapshot** of all branchable blocks and structured fields, indexed by a content hash (`SHA-256`).
- Unmodified document blocks (paragraphs, diagrams, tables) reference immutable block IDs, ensuring block-level storage sharing and deduplication.
- Snapshots eliminate slow, iterative delta-replay chains when rendering branch states or calculating diffs.

---

## 3. Three-Way Diff & Conflict Detection Algorithm

When merging `source_branch` (Head $H$) into `target_branch` (Current Main $M$) from common ancestor $B$ (Base Revision):

```
Three-Way Evaluation Matrix per Block / Field:
┌─────────────────────┬─────────────────────┬─────────────────────┐
│ Base (B) vs Main(M) │ Base(B) vs Head(H)  │ Outcome / Action    │
├─────────────────────┼─────────────────────┼─────────────────────┤
│ Identical           │ Identical           │ Clean (No change)   │
│ Identical           │ Modified            │ Auto-apply Head (H) │
│ Modified            │ Identical           │ Retain Main (M)     │
│ Modified            │ Modified (Same val) │ Clean (Consensus)   │
│ Modified            │ Modified (Diff val) │ ⚠️ MERGE CONFLICT   │
└─────────────────────┴─────────────────────┴─────────────────────┘
```

### Conflict Resolution Workflow
1. When a Merge Request is opened, the system computes the 3-way diff between $B$, $M$, and $H$.
2. If conflicts are detected:
   - The MR state transitions to `conflicted`.
   - The UI presents a side-by-side visual diff tool highlighting the conflicting blocks or field values.
   - The user can select `Use Main`, `Use Branch`, or manually author a `Resolved Block`.
3. Resolving all conflicts produces a new merge staging revision.

---

## 4. Review Policies & Atomic Merging

### 4.1 Approval Policies
Projects can enforce one of four approval policies:
- **Owner Only**: Only the project owner can approve and merge.
- **Assigned Reviewer**: At least one assigned reviewer must approve.
- **N Approvals**: Requires $N$ independent approvals from project contributors.
- **Unanimous**: Every collaborator with `reviewer` role must approve.

### 4.2 Approval Invalidation (Stale Approval Prevention)
If an approval is submitted on revision $H_1$, and the branch author subsequent pushes commit $H_2$:
- The system checks: `merge_request_approvals.head_revision_id_at_approval != current_head_revision_id`.
- Stale approvals are automatically invalidated, requiring re-review.

### 4.3 Atomic Merge Transaction
```sql
BEGIN;
  -- 1. Acquire transactional advisory lock on target project to serialize concurrent merges
  SELECT pg_advisory_xact_lock(hashtext('project_merge_' || :project_id::text));

  -- 2. Verify target branch head has not moved past the expected base
  -- 3. Insert new canonical revision R_merge
  -- 4. Update projects.canonical_revision_id = R_merge.id
  -- 5. Mark merge_requests.status = 'merged'
  -- 6. Write to audit_logs
COMMIT;
```
Advisory locking guarantees absolute concurrency safety: simultaneous merge attempts are serialized with zero lost updates.
