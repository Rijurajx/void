# SKILLS REGISTRY & EVALUATION — VOID

This registry records all evaluated external skills and installed workspace-specific agent skills.

---

## 1. Evaluation of External Skills Requested in Brief

| Skill Name | Upstream Source | Evaluation & Architectural Verdict |
| :--- | :--- | :--- |
| **frontend-design** | `anthropics/skills` | **High Value — Principles Integrated**. Enforces design planning before code, combats generic UI defaults, and rejects template boilerplate. We have baked its core principles directly into `.agents/skills/project-design-system` and `docs/design/ANTI_SLOP_CHECKLIST.md`. |
| **impeccable** | `pbakaus/impeccable` | **High Value — Principles Integrated**. Introduces structured UI auditing, critique passes, and token extraction. We adapted its audit loops into `.agents/skills/project-ui-audit` and the design token architecture. |
| **ui-ux-pro-max** | `nextlevelbuilder/ui-ux-pro-max-skill`| **Evaluated**. Provides generic UX guidelines. Our custom monochromatic design system takes strict precedence over its generic recommendations. |
| **vercel-agent-skills** | `vercel-labs/agent-skills` | **Evaluated**. Useful for Next.js App Router and React Server Component guidelines. Adopted into `.agents/rules/engineering-standards.md`. |

*Note*: In accordance with the security brief ("Do not run unknown remote shell scripts or expose secrets to third-party skills... Our own product requirements take precedence"), we have synthesized the best practices of these external skills directly into our native workspace-scoped `.agents/skills/` without introducing unverified external dependencies.

---

## 2. Workspace-Specific Custom Skills

All custom skills are located in `.agents/skills/` and conform to Antigravity's progressive disclosure standard (`SKILL.md` with YAML frontmatter):

1. **`project-design-system`** ([SKILL.md](file:///Users/rijuraj/Abyss/personal%20codes/void/.agents/skills/project-design-system/SKILL.md)): Enforces monochromatic tokens, typography, and anti-AI-slop rules.
2. **`project-architecture`** ([SKILL.md](file:///Users/rijuraj/Abyss/personal%20codes/void/.agents/skills/project-architecture/SKILL.md)): Enforces database constraints, hybrid custom fields, and API contracts.
3. **`project-context-management`** ([SKILL.md](file:///Users/rijuraj/Abyss/personal%20codes/void/.agents/skills/project-context-management/SKILL.md)): Automates session startup, context updates, and handoffs.
4. **`project-security-review`** ([SKILL.md](file:///Users/rijuraj/Abyss/personal%20codes/void/.agents/skills/project-security-review/SKILL.md)): Audits multi-tenancy, SSRF defenses, and CapBAC capability checks.
5. **`project-feature-development`** ([SKILL.md](file:///Users/rijuraj/Abyss/personal%20codes/void/.agents/skills/project-feature-development/SKILL.md)): Guides the step-by-step implementation of new features.
6. **`project-ui-audit`** ([SKILL.md](file:///Users/rijuraj/Abyss/personal%20codes/void/.agents/skills/project-ui-audit/SKILL.md)): Executes visual, responsiveness, and accessibility audits.
7. **`project-release-validation`** ([SKILL.md](file:///Users/rijuraj/Abyss/personal%20codes/void/.agents/skills/project-release-validation/SKILL.md)): Validates releases against the 15 critical test scenarios.
