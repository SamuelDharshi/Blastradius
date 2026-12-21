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

## 2026-12-21

- Added the MIT license.
- Each `assess_change_risk` call now writes one line to the Forge log, so a Rovo call can be told apart from silence.
- Remove sample data hit a 403 until the Delete issues permission was granted in project PAY. The error message now says how to fix it. After the grant: removed, loaded again, and the new payments, auth and checkout changes (PAY-16, PAY-17, PAY-18) scored 76, 35 and 2. Verified.
- Rovo agent: verified. Earlier attempts reached Rovo's default agent or an action whose required input was never called. After a panel button opened our agent and a second action with an optional input was added, the log showed the call for PAY-16 and Rovo returned the cited 76 NO-GO.
- A fresh install on a second site has not been tested.
- Built the suspect changes action (recent non-incident work items on the same components as an incident), added to the Rovo agent only. Deployed to development and production. Verified 2026-12-21: a new Rovo chat asked about incident PAY-12, the log showed `list_suspect_changes called` and no error followed.
