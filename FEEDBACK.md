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

## A second finding: a Rovo agent silently skips an action with a required input

This one is a defect, not a discovery problem, and it is already known to Atlassian but unsolved.

### The problem

On 21 December 2026 our agent listed an action in its `actions` and the agent was reached the right way (opened from our own panel with the agent preselected). Rovo answered, but the Forge function never ran. The function logs showed nothing, and no error reached the developer or the user. The action was a `GET` with one input, `issueKey`, marked `required: true`.

### The real pain point

The failure is **silent and looks like a model decision**. A developer cannot tell whether the model chose not to call the action, the manifest is wrong, or the platform dropped the call. We spent hours changing prompts, which was the wrong place to look.

The community has hit the same wall repeatedly:

- [Rovo agent doesn't want to invoke CREATE action](https://community.developer.atlassian.com/t/rovo-agent-doesnt-want-to-invoke-create-action/85234): the confirmed workaround was `required: false` on inputs and `actionVerb: GET`. A tracker item, FRGE-1601 ("Rovo actionVerbs other than GET do not reliably get invoked"), was raised there.
- [Rovo Agent action fails when added to existing Forge app](https://community.developer.atlassian.com/t/rovo-agent-action-fails-when-added-to-existing-forge-app/102254): same symptom, no function logs, and the item was still at Needs Triage in the thread.
- [Agent doesn't pass the required inputs](https://community.developer.atlassian.com/t/agent-doesnt-pass-the-required-inputs/86944): required inputs are not reliably filled in by the agent.

### What could have been done

The manifest already knows an input is required. Two things were possible at design time:

1. Treat a required input as a **conversation step**: if the agent cannot fill it from context, ask the user, then call the action.
2. If the platform will not or cannot call an action, **say so**: return a visible error to the user and write a line to the app's logs.

### The near-perfect solution

| Layer | Change |
| --- | --- |
| Agent runtime | If a required input is missing, ask the user for it instead of answering without the action |
| Developer tooling | Log "agent X skipped action Y: required input Z was not supplied" in `forge logs` and the developer console |
| Manifest validation | `forge lint` warns when an agent lists an action with required inputs and a verb that is known to be unreliable, and points to the fix |
| Docs | State the rule on the rovo-action page, next to the `required` property, whose documented type already disagrees between the table (string) and the examples (boolean) |

### What we did and what we can and cannot say

We added a second action for the agent with an optional `issueKey` and the same function, left the original for MCP clients (where the required input works), and rewrote the agent prompt to describe the action's return value. On the next attempt the function ran, and Rovo answered with our cited score and advice line.

We changed the input and the prompt in the same deploy, so we cannot isolate which one mattered. The pattern matches the community reports, which point to the input. We have not tested other apps.

| What we saw | Why it hurts | Suggestion |
| --- | --- | --- |
| The agent answered and no function ran, with no error shown | Hours lost on prompts instead of the manifest | Log and surface skipped actions with the reason |
| A required input silently prevents the call | The same action works as an MCP tool | Ask the user for the missing input, or fail loudly |
| Entry point matters: plain Ask Rovo uses Rovo's own agent | A user thinks they asked our agent | Show the agent name and its actions in the chat header |

## Smaller friction we hit

| Area | What happened | Suggestion |
| --- | --- | --- |
| Issue panel discovery | The panel is hidden until each user adds it from the Apps button, so a new user sees nothing | Let admins pin an app panel by default for a project |
| Component criticality | Jira components have no labels or tier field, so we mark tier-1 in the description text | A structured criticality field on components |
| Incident date | There is no created-date backdating, so seeded history needs a custom label | A standard "occurred at" field on incidents |
| Forge CLI without a terminal | Creating a Developer Space fails when prompts cannot render | Accept the space name as a flag |
