# PROGRESS (2026-12-20)

## Works (verified locally)
- Scoring engine and seed data: 19 Vitest tests green (PAY-311 NO-GO 76, AUTH-45 CAUTION 35, WEB-90 GO 2).
- `tsc --noEmit` clean.
- `forge lint`: 0 errors, 1 warning (`app.rovo`).

## Deployed
- 2026-12-20: registered and deployed to the development environment (app version 2.0.0, eligible for Runs on Atlassian). Installed on samueldharshi.atlassian.net (development). Seed verified; panel on PAY-7 (role PAY-311) shows NO-GO 76 with cited reasons.

## Written, never run on Jira
- Jira data access, assess, panel, admin page, seed/reset, Rovo action, agent, `rovo:mcp`, LLM summary.

## Gates
- Gate 1, 2, 3: **not passed**. Installed; PAY-311 panel verified. All three panels verified 2026-12-20 (PAY-7 NO-GO 76, PAY-8 CAUTION 35, PAY-9 GO 2): Gate 2 passed. MCP tool called from Claude Code returned PAY-7 NO-GO 76, PAY-8 CAUTION 35, PAY-9 GO 2 with the LLM off, matching the panels: Gates 1 and 3 passed for MCP. LLM on: panel summary shown, score still 76. Rovo action/agent still unchecked.

## Cut / not started
- Bitbucket, `suspect-changes`, Teamwork Graph (echo query not run).

## Deviations from spec
- Tier-1 is marked in the component description (components have no labels).
- One action, `assess_change_risk`, backs both Rovo and MCP (no `src/mcp/`).
- `app.rovo` omitted: CLI 14.2.0 rejects it; docs require it from 2027-01-05.
- Extra `notes[]` field on results.

## Environment notes
- Atlassian CLI pinned to @forge/cli@14.2.0 (16.x needs newer Node than 22.13.1). Foundry also provides a `forge` binary.
- Forge CLI analytics off.
- Devpost pages return 403 to automated fetches, so hackathon rules are unverified.

## Risks to check at first deploy
- `llm` module may need eligibility/approval; if deploy rejects it, remove the block and return null from `engine/llm.ts`.
- Project creation template key and Incident type scheme update need a Jira admin.

## Website (2026-12-20)
- `site/`: landing page with 3D field, scoring playground, agent guide. Published at https://blastradius.luffyy.tech.
- Production environment deployed; installation link created and added to INSTALL.md.
