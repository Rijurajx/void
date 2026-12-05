# IDENTITY & AUTHENTICATION SPECIFICATION — VOID

## 1. Unified Identity Philosophy

To ensure zero security degradation and maintain a single authorization engine, **Standard Users** and **Workspace-Scoped Private Members** share the same foundational `users` table and session verification pipeline.

A "Private Member" is not a separate ad-hoc table or shared password; it is a first-class user identity whose security boundary is locked to a single issuing workspace.

```mermaid
flowchart TD
    subgraph IdentityTypes ["Identity Ingestion"]
        STD["Standard User (OAuth / Magic Link)"] --> USER_ROW["users Table (Unique UUID)"]
        PRIV["Private Member (Owner Provisioned)"] --> USER_ROW
    end

    subgraph Credentials ["Credential Associations"]
        USER_ROW --> AUTH_ID["auth_identities (OAuth Tokens / Password Hash)"]
        USER_ROW --> PRIV_CRED["private_member_credentials (Temporary Token / Scoped)"]
    end

    subgraph SessionIssuance ["Unified Token Issuance"]
        AUTH_ID --> TOKEN_ISSUE["JWT Issuer (Claims: user_id, scoped_workspace_id, is_private)"]
        PRIV_CRED --> TOKEN_ISSUE
    end

    subgraph Guardrails ["Security Enforcement"]
        TOKEN_ISSUE --> API_REQ["API Request"]
        API_REQ --> SCOPE_FILTER{"Is Private Member?"}
        SCOPE_FILTER -- Yes --> LOCK["Force workspace_id == scoped_workspace_id\nBlock cross-workspace queries\nBlock public profile lookups"]
        SCOPE_FILTER -- No --> MULTI["Allow workspace switching to authorized workspaces"]
    end
```

---

## 2. Standard Identity Workflow

- **Supported Providers**: Google OAuth2, GitHub OAuth2, Email Magic Link, Email + Password (Argon2id).
- **Session Tokens**: Short-lived Access JWT (15 minutes) + Long-lived Refresh Token (30 days, sliding window) stored in HttpOnly, Secure, SameSite=Strict cookies.
- **Capabilities**: Can create personal workspaces, invite members, accept invitations to external workspaces, manage global preferences.

---

## 3. Workspace-Scoped Private Member Workflow

### 3.1 Provisioning Phase (Owner Action)
1. Workspace Owner navigates to `Settings -> Team -> Add Private Member`.
2. Owner inputs:
   - Desired Display Name (e.g., `Alex Contractor`).
   - Role / Base capability grant.
   - Credential Expiration window (e.g., 7 days to activate).
3. System executes:
   - Generates random 128-bit Member Identifier: `pm_a7f92b...`.
   - Generates cryptographically secure 16-character alphanumeric temporary secret: `Secr3t-9xK2-mP4q`.
   - Computes Argon2id hash of secret and persists in `private_member_credentials`.
   - Inserts `users` record with `is_private_member = TRUE`, `scoped_workspace_id = workspace.id`.
   - Inserts `workspace_memberships` record with role `member`.
4. System returns a one-time activation link containing the unhashed token fragment:
   `https://void.app/join/private?id=pm_a7f92b...&token=...`

### 3.2 Activation Phase (Private Member Action)
1. Member opens the activation link.
2. System validates:
   - Expiration timestamp.
   - Hash match against `private_member_credentials`.
   - Workspace status is active.
3. Member completes activation form:
   - Sets secure password.
   - Updates display handle / avatar.
4. System clears `temporary_password_hash`, sets `must_change_password = FALSE`, and issues authenticated session cookie.

### 3.3 Security Guardrails for Private Members
- **Zero Cross-Workspace Discovery**: Any API request attempting to query or pass a `workspace_id` other than `scoped_workspace_id` returns an immediate `403 Forbidden`.
- **No Global Search**: Private members cannot query the global user directory or see other workspaces owned by the creator.
- **Instant Revocation**: The workspace owner can click "Suspend" or "Revoke" at any moment, invalidating all active sessions for that private member instantly via database session revocation.
- **Audit Lineage**: Every task completion, comment, branch edit, or review action made by a private member is permanently associated with their unique `user_id`.

---

## 4. Cryptographic Standards

- **Password Hashing**: Argon2id (`t=3, m=65536 (64MB), p=4`).
- **Session Secrets**: Generated using `secrets.token_urlsafe(32)` (256-bit entropy).
- **JWT Signatures**: Ed25519 (EdDSA) or RS256 with key rotation support.
- **CSRF Protection**: Double-submit cookie with cryptographically bound token on mutating methods (`POST`, `PUT`, `PATCH`, `DELETE`).

---

## 5. MCP OAuth 2.1 (PKCE S256) & Personal Access Tokens (PATs)

VOID's stateless Streamable HTTP MCP endpoint (`/mcp`) supports both **OAuth 2.1** (for ChatGPT custom MCP plugins and compliant MCP clients) and **PATs (`void_pat_...`)** (for Claude Desktop, Cursor, and CLI tools):

- **Discovery**:
  - `GET /.well-known/oauth-protected-resource/mcp` (RFC 9728)
  - `GET /.well-known/oauth-authorization-server` (RFC 8414)
  - Unauthenticated `/mcp` requests return `401 Unauthorized` with `WWW-Authenticate: Bearer resource_metadata="..."`.
- **Client Registration**:
  - Dynamic Client Registration (`POST /oauth/register`, RFC 7591)
  - Client ID Metadata Documents (CIMD) for `https://` `client_id` URLs (SSRF-guarded)
- **Authorization & Consent**:
  - `GET /oauth/authorize` redirects to VOID's Next.js consent UI (`/oauth/consent`), integrating with VOID login/Google OAuth and allowing per-workspace pinning and granular scope selection (`workspaces:read`, `projects:read/write`, `competitions:read/write`, `tasks:read/write`, `researches:read/write`, `share:write`).
- **Tokens, Revocation & Audit**:
  - PKCE `S256` verified in constant time; single-use 5-minute authorization codes; 1-hour audience-bound JWT access tokens (`type="mcp_oauth"`) with `jti` revocation check; 30-day rotating refresh tokens (`POST /oauth/token`, `POST /oauth/revoke`).
  - Rate-limited and logged to `mcp_audit_logs`, with full CapBAC enforcement on every tool call.
