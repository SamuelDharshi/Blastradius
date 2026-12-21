# Platform feedback: Rovo can answer with an opinion when an app has the answer

## Summary

We installed an app that returns a fixed, cited risk score for a Jira work item. When we asked Rovo Chat to assess that work item, it wrote a confident risk assessment of its own, did not use the app's score, and did not say so. A user cannot tell an opinion from a result computed from their data.

**What we ask for:** show where an answer came from, and prefer an installed app's tool when one clearly fits.

## What we observed

Site: one Jira Cloud site with the app installed. Date: 20 December 2026. Two attempts in Rovo Chat.

| | Our app (panel and MCP tool) | Rovo Chat |
| --- | --- | --- |
| Verdict | 76, NO-GO | "Critical / High" |
| Method | Fixed rules | Free-form reasoning |
| Sources | PAY-3, PAY-1, PAY-2 with points | PAY-1, PAY-2, PAY-3 with its own explanations |
| Extra claims | None | Stripe, Adyen, card networks, ledger, order fulfilment, webhook services |
| Said the app's tool was not used | n/a | No |

The demo data contains none of the services or vendors in the last row. The answer also gave mitigation thresholds (for example, trip a breaker at 5% failures) that come from no record in the site.

**What we do not know:** we did not confirm that our Blast Radius agent was selected in either attempt, and the answers read like default Rovo Chat. We have not tested this on other sites or with other apps. So this is a report about discovery and provenance in the default chat, not a proven routing defect.

## The pain point

- **For the developer of an app:** the deterministic result you built can be bypassed by the assistant beside it, unless the user knows to pick your agent.
- **For the user:** two numbers-shaped answers for one question. The fluent one is the one that cannot be checked.
- **For the organisation:** a change gate is only useful if everyone gets the same verdict. Chat answers varied in structure and claims between the two attempts.

## Why it matters to what Atlassian is building

Rovo actions, agents and MCP tools exist so that apps can give assistants real capabilities. That value depends on the assistant reaching for them, and on the user knowing when it did not.

```
  Today                                     Proposed

  "Assess PAY-7"                            "Assess PAY-7"
        |                                         |
        v                                         v
   Rovo Chat                                 Rovo Chat
        |                                         |
        v                                    does an installed tool claim
  writes an assessment                       "risk of a Jira work item"?
  from page content and                        |               |
  general knowledge                           yes              no
        |                                      |               |
        v                                      v               v
  user trusts it                        call the tool,     answer, and label it
                                        show its result    "general reasoning,
                                        and name it         not from a tool"
```

## Proposed fix

### 1. Provenance on every answer (smallest change, largest effect)

Under each answer, list the tools that ran. If none ran, say "No app tools used. This is general reasoning."

### 2. Let actions declare what they are authoritative for

A manifest hint such as this (**proposed, not an existing field**):

```yaml
action:
  - key: assess_change_risk
    name: Assess change risk
    authoritativeFor:
      subject: jira:workItem
      intents: [assess risk, is this safe to merge, blast radius]
```

### 3. Routing rule

1. The question is about an entity the user has open or named.
2. An installed, permitted, read-only action declares that intent.
3. Call it, or offer it in one click: "Blast Radius can score this. Run it?"
4. Show the tool's numbers unchanged. Any commentary is visibly separate.

Read-only (`GET`) actions only, so routing can never change data.

### 4. Admin control

A per-site switch: prefer app tools automatically, ask first, or never.

## Risks and answers

| Risk | Answer |
| --- | --- |
| Apps over-claim intents to grab traffic | Admin control, a cap on intents, review at distribution |
| Two apps claim the same intent | Show both and let the user choose |
| Extra latency | One read-only call, with the plain answer as fallback |
| Permissions | Run as the current user, as actions do now |

## How we would know it works

- Share of risk questions on a site with the app that end in a tool call.
- Share of answers carrying a provenance line.
- Same question, same verdict, across chat, panel and MCP.

## What we did in our own app

We cannot change how Rovo Chat routes. Within our app:

- Every incident reason carries its source work item; the other reasons name the rule.
- The score is computed by code; the LLM summary cannot change it.
- A dedicated agent instructs the model never to recompute or estimate the score. Once it was reached, it called our action and quoted our advice line (verified on 21 December 2026, see below).
- The MCP tool was verified from Claude Code and returned the same scores as the panel.

## A second finding: an action with a required input was never called

On 21 December 2026 we opened Rovo from our own panel with our agent preselected. For several attempts the Forge function logs showed no invocation at all. The action declared its one input as `required: true`. Developer community threads report the same silence for required inputs and for verbs other than GET (the tracker item FRGE-1601). We added a second action for the agent that has an optional input and the same function, kept the original for the MCP tool, and the next attempt called the function and returned the cited score.

| What we saw | Why it hurts | Suggestion |
| --- | --- | --- |
| The agent answered and no function ran, with no error shown to the developer or the user | We could not tell a routing problem from a manifest problem for hours | Show in the logs or the console that an agent skipped or could not call a listed action, and why |
| A required input silently prevents the call | The same action works as an MCP tool | Let the agent ask the user for a missing required input, or fail loudly |

## Smaller friction we hit

| Area | What happened | Suggestion |
| --- | --- | --- |
| Issue panel discovery | The panel is hidden until each user adds it from the Apps button, so a new user sees nothing | Let admins pin an app panel by default for a project |
| Component criticality | Jira components have no labels or tier field, so we mark tier-1 in the description text | A structured criticality field on components |
| Incident date | There is no created-date backdating, so seeded history needs a custom label | A standard "occurred at" field on incidents |
| Forge CLI without a terminal | Creating a Developer Space fails when prompts cannot render | Accept the space name as a flag |
