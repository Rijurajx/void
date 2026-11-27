---
name: project-security-review
description: >-
  Audits code for multi-tenant isolation, SSRF vulnerabilities, prompt injection, and CapBAC capability enforcement.
  Activate whenever touching authentication, authorization, external URL scraping, file storage, or AI tool calls.
---

# Project Security Review Skill

This skill enforces zero-trust security and data leak prevention.

## Mandatory Verification Checks

1. **Multi-Tenancy & Private Identities**:
   - Verify that every SQL query filters by `workspace_id`.
   - Verify that private members cannot pass or query any `workspace_id` other than their `scoped_workspace_id`.
2. **SSRF Guard in AI Ingestion**:
   - Verify DNS pre-flight checks block loopback (`127.0.0.0/8`, `::1`), RFC 1918 private IPs, and cloud metadata (`169.254.169.254`).
   - Verify protocol whitelist (`http`, `https` only). Max payload = 15MB. Timeout = 10s.
3. **Prompt Injection & Proposal Gating**:
   - External web/document content must be wrapped in `<untrusted_external_data>`.
   - AI tools can only stage **Proposals**; canonical database writes strictly require manual human approval.
4. **File Storage**:
   - Verify S3/R2 buckets are private. Files require signed URLs (300s TTL) with `resource.read` permission checks.
