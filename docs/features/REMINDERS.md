# SCHEDULING & NOTIFICATION SPECIFICATION — VOID

## 1. Zero-Redis Transactional Job Architecture

To keep operational overhead and hosting costs minimal while guaranteeing 100% crash durability, VOID uses a **PostgreSQL-backed transactional job queue**:

```mermaid
flowchart TD
    subgraph TriggerLayer ["Job Enqueueing"]
        MUTATION["User Action / Entity Mutation\n(e.g., Set Task Due Date or Ingest URL)"]
        MUTATION --> TX["Single ACID Transaction"]
        TX --> ENTITY["Insert/Update Entity Row"]
        TX --> JOB["Insert scheduled_jobs Row\n(status: 'queued', scheduled_for: UTC)"]
    end

    subgraph WorkerPool ["Async Background Worker"]
        POLL["Worker Poll Loop (Every 500ms / LISTEN notify)"]
        POLL --> LOCK["SELECT ... FOR UPDATE SKIP LOCKED\nWHERE status = 'queued' AND scheduled_for <= NOW()"]
        LOCK --> DISPATCH["Execute Job Handler"]
        DISPATCH --> SUCCESS{"Job Succeeded?"}
        SUCCESS -- Yes --> DONE["UPDATE scheduled_jobs SET status = 'completed'"]
        SUCCESS -- No --> RETRY["Exponential Backoff / DLQ"]
    end

    subgraph NotificationDelivery ["Delivery Channels"]
        DISPATCH --> CHANNELS{"Channel"}
        CHANNELS --> SSE["In-App Real-Time (Server-Sent Events)"]
        CHANNELS --> PUSH["Web Push API (VAPID Signed)"]
        CHANNELS --> EMAIL["Transactional Email (SMTP / Resend API)"]
    end
```

### 1.1 Advantages over Celery + Redis
1. **Zero Multi-System Inconsistency**: Jobs are committed in the exact same transaction as the database change. If a transaction rolls back, no dangling job is fired.
2. **Zero Extra Server Costs**: Operates entirely within the existing PostgreSQL instance.
3. **Pluggable Abstraction**: The worker layer implements an abstract `JobQueue` protocol. If system load exceeds 5,000 jobs/sec, Redis/Celery can be dropped in without altering domain services.

---

## 2. Notification Channels & Idempotency

### 2.1 State Machine & Idempotency Key
Every notification is assigned an idempotency key:
`idempotency_key = sha256(user_id + resource_id + remind_at.isoformat() + channel)`

```
┌─────────┐      Acquire Lock      ┌──────────┐      Dispatch      ┌────────┐
│ pending │ ─────────────────────> │ in_flight│ ─────────────────> │  sent  │
└─────────┘                        └──────────┘                    └────────┘
     │                                  │
     │ Cancelled                        │ Error (Max attempts reached)
     ▼                                  ▼
┌───────────┐                      ┌──────────┐
│ cancelled │                      │  failed  │
└───────────┘                      └──────────┘
```

### 2.2 Channel Implementations
- **In-App Real-Time**: Lightweight Server-Sent Events (SSE) connected to client browser. Delivers instant badges, unread toast notifications, and live task transitions.
- **Web Push Notifications**: Compliant with RFC 8291 / 8292. Uses VAPID key pairs. Delivers background alerts even when the browser tab is closed.
- **Transactional Email**: Formatted responsive HTML emails for critical deadlines, invitations, and merge request review assignments.

---

## 3. Timezone Normalization & Scheduling Intelligence

### 3.1 Timezone Handling Rules
- All database timestamps are strictly stored in `TIMESTAMPTZ` (UTC).
- Competitions preserve both `timezone` (e.g., `America/Los_Angeles`) and original local time strings to prevent ambiguous daylight-saving shifts.
- Client requests pass user local timezone offsets; all calculations and projections convert dynamically for display.

### 3.2 Scheduling Intelligence Warnings
The platform executes scheduled analysis sweeps to detect:
1. **Overlapping Hackathons**: Two registered hackathons with concurrent building or submission windows.
2. **Submission Workload Spikes**: Multiple major milestones or submissions scheduled within 48 hours of each other.
3. **Critical Path Blockers**: Tasks on the critical path to an upcoming milestone that have uncompleted prerequisite tasks.
