---
name: project-release-validation
description: >-
  Validates production readiness across security, tests, data integrity, and performance before releases.
  Activate when preparing a milestone delivery or production deployment.
---

# Project Release Validation Skill

This skill performs final release verification against the 15 mandatory test scenarios.

## Mandatory Validation Checklist

- [ ] All 15 verification scenarios in `docs/engineering/TESTING_STRATEGY.md` pass.
- [ ] Database migrations are reversible and tested against fresh database instances.
- [ ] SSRF pre-flight tests pass against malicious payloads (`127.0.0.1`, `169.254.169.254`).
- [ ] Anti-AI-slop design audit passes with zero violations.
- [ ] All environment variables are documented in `.env.example` with zero committed secrets.
- [ ] Performance benchmarks meet targets: API P95 < 100ms, Dashboard TTI < 1.2s.
