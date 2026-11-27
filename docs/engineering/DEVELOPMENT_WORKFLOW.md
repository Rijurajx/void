# DEVELOPMENT WORKFLOW & ENGINEERING DISCIPLINE — VOID

## 1. Feature Lifecycle Protocol

Every engineering change in VOID follows an 8-stage lifecycle:

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│ 1. Spec & ID │ ──> │ 2. Schema    │ ──> │ 3. API &     │ ──> │ 4. UI &      │
│    Lookup    │     │    Migration │     │    CapBAC    │     │    Tokens    │
└──────────────┘     └──────────────┘     └──────────────┘     └──────────────┘
                                                                      │
┌──────────────┐     ┌──────────────┐     ┌──────────────┐            │
│ 8. Handoff & │ <── │ 7. Trace     │ <── │ 6. Anti-Slop │ <──────────┘
│    State Log │     │    Matrix Up │     │    Audit     │
└──────────────┘     └──────────────┘     └──────────────┘
```

1. **Spec & ID Lookup**: Identify the requirement ID in `docs/state/FEATURE_MATRIX.md` (e.g., `TSK-001`).
2. **Schema & Migration**: Write SQLAlchemy model and Alembic migration. Test upgrade and rollback.
3. **API & CapBAC**: Implement FastAPI routes with Pydantic v2 schemas and capability dependency checks.
4. **UI & Tokens**: Build components using Radix UI and Tailwind tokens matching `docs/design/DESIGN_TOKENS.md`.
5. **Automated Testing**: Write Pytest integration tests verifying happy path, 403 Forbidden scenarios, and data isolation.
6. **Anti-Slop Audit**: Run `docs/design/ANTI_SLOP_CHECKLIST.md` on frontend components.
7. **Matrix Update**: Mark requirement status in `docs/state/FEATURE_MATRIX.md` as `Implemented` or `Verified`.
8. **Handoff Log**: Record completed changes in `docs/state/SESSION_HANDOFF.md`.

---

## 2. Git Branch & Commit Hygiene

- **Branch Naming**:
  - `feat/<req-id>-<short-description>` (e.g., `feat/auth-002-private-identities`)
  - `fix/<req-id>-<short-description>`
- **Commit Messages**: Conventional commits with requirement references:
  `feat(auth): implement private member credential provisioning [AUTH-002]`
