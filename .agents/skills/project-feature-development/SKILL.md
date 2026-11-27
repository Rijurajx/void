---
name: project-feature-development
description: >-
  Standardizes feature implementation from requirements through design, testing, and documentation.
  Activate when implementing a new functional domain, API endpoint group, or UI view.
---

# Project Feature Development Skill

This skill defines the end-to-end implementation workflow for any feature in VOID.

## Step-by-Step Feature Workflow

1. **Requirement Analysis**:
   - Locate the requirement ID in `docs/state/FEATURE_MATRIX.md` (e.g., `TSK-001`).
   - Read the corresponding domain specification in `docs/features/`.
2. **Database & API Contracts**:
   - Write or update SQLAlchemy models in `apps/api/src/models/`.
   - Generate Alembic migration and apply.
   - Implement Pydantic v2 schemas and FastAPI route handlers with CapBAC capability checks.
3. **Frontend Implementation**:
   - Build accessible UI components using Radix UI and Tailwind tokens.
   - Implement optimistic TanStack Query mutations.
   - Enforce the [Anti-AI-Slop Checklist](file:///Users/rijuraj/Abyss/personal%20codes/void/docs/design/ANTI_SLOP_CHECKLIST.md).
4. **Automated Verification**:
   - Write backend Pytest integration tests.
   - Verify responsive behavior at 375px and 1440px viewports.
5. **State Update**:
   - Update `docs/state/FEATURE_MATRIX.md` from `In Progress` to `Implemented`.
