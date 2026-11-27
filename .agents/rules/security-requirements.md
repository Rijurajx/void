# Workspace Rule: Security Requirements

## Non-Negotiable Security Policies

1. **Zero-Trust Multi-Tenancy**:
   - Every SQL query and ORM operation must enforce `workspace_id = :current_workspace_id`.
   - Workspace-scoped private members must have their token claims validated: `token.scoped_workspace_id == requested_workspace_id`. Any cross-workspace request must return `403 Forbidden`.
2. **SSRF Hardening (AI Ingestion Engine)**:
   - All user-submitted URLs must undergo pre-flight DNS resolution before opening network sockets.
   - Reject immediately if target IP falls in:
     - Loopback (`127.0.0.0/8`, `::1`)
     - RFC 1918 Private ranges (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`)
     - Cloud metadata services (`169.254.169.254`)
   - Restrict protocols strictly to `http://` and `https://`. Disallow `file://`, `ftp://`, `gopher://`.
   - Maximum redirect limit = 3; Maximum payload cap = 15MB; Timeout = 10s.
3. **Prompt Injection Mitigation**:
   - Treat external HTML, markdown, and PDF content as untrusted input.
   - Isolate external data inside structured XML tags: `<untrusted_external_data>...</untrusted_external_data>`.
   - Never allow LLM outputs to directly execute arbitrary commands or bypass CapBAC capability checks.
4. **Cryptographic Standards**:
   - Password hashing: Argon2id (`time_cost=3`, `memory_cost=64MB`, `parallelism=4`).
   - Session tokens: Ed25519 or RS256 signed asymmetric JWTs (15 min access token + 30-day rotating refresh cookie).
   - Temporary invite tokens: 256-bit cryptographically secure random bytes (`secrets.token_urlsafe(32)`).
5. **File Access Protection**:
   - S3/R2 storage buckets must remain private.
   - File downloads must use short-lived presigned URLs (300s TTL) generated only after verifying the user possesses `resource.read`.
