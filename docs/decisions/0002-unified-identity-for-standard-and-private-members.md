# ADR 0002: Unified Identity Substrate for Standard and Private Members

## Status
Accepted

## Context
The product requires two collaboration modes: Standard Users (OAuth / Email) and Workspace-Scoped Private Members (isolated identities created by workspace owners without requiring platform registration). Implementing two divergent authentication backends introduces security vulnerabilities, code duplication, and broken audit trails.

## Decision
We implement a **Unified Identity Architecture**:
- Both Standard Users and Private Members map directly to a single `users` table row with a unique UUID.
- Private Members have `is_private_member = TRUE` and a non-null `scoped_workspace_id`.
- Credentials polymorphically link via `auth_identities` (standard OAuth/passwords) or `private_member_credentials` (owner-provisioned activation tokens).
- Session JWTs carry `scoped_workspace_id` and `is_private` claims.
- The authorization middleware strictly rejects any private member request targeting a workspace other than their assigned tenant.

## Consequences
- **Positive**: Single authorization engine for all users. Unified foreign keys for task assignments, audit logs, comments, and reviews. Zero ad-hoc auth backdoors.
- **Negative**: Requires strict tenant-isolation checks in middleware to prevent private members from accessing global endpoints.
