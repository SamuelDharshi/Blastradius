# Demo script (4:40)

Keys on samueldharshi.atlassian.net after the 2026-12-21 reload: payments change = PAY-16, auth change = PAY-17, checkout change = PAY-18. Before recording: LLM summary off, app panel already added to all three items, cookie banner closed, no tokens on screen.

| Time | Screen | Say |
| --- | --- | --- |
| 0:00-0:35 | Title, then a Jira board | "AI agents write changes faster than anyone can recall which parts of the system broke last month. Blast Radius answers that before the merge." |
| 0:35-1:15 | Admin page: install, Load sample data | "One button creates components, incidents and three changes." |
| 1:15-2:05 | PAY-16 panel; click an incident link | "NO-GO, 76. Two recent Sev-1s, one incident still open, a tier-1 service, 240 lines. Every incident links to its source." |
| 2:05-2:25 | Toggle LLM on, recompute; toggle off, recompute | "The model can write a summary. It can't move the score." |
| 2:25-3:30 | Claude Code calls `assess_change_risk` | Ask: `Before refactoring payment retry logic (PAY-16), assess the change risk and plan accordingly.` Show the tool call, NO-GO, and the agent splitting the change. |
| 3:30-4:05 | PAY-17, then PAY-18 | "Same engine: CAUTION 35, and GO 2 for a copy change." |
| 4:05-4:40 | Architecture slide | "Apps for Software Teams, with the Best Atlassian MCP bonus. Deterministic, cited, and no external egress." |

The PR card segment is left out because it is not built.

## Rovo scene (added 2026-12-21, about 16 s, after the Claude Code scene)

Open the Blast Radius panel from the Apps icon under the title, press **Ask the Blast Radius agent**, hold the answer (76, reasons, advice line). Do not open plain Ask Rovo: that gives Rovo's own answer.

Say: "The same tool is also a Rovo agent. From the panel I click Ask the Blast Radius agent. Rovo opens with our agent selected, calls the action, and returns the same seventy six, with every reason and its source."

Keys after the 2026-12-21 reload: payments change PAY-16, auth change PAY-17, checkout change PAY-18; incidents PAY-10, PAY-11 (Sev-1) and PAY-12 (open Sev-2).

