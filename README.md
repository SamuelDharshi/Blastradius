<p align="center">
  <img src="site/public/logo.svg" width="96" height="96" alt="Blast Radius logo">
</p>

<h1 align="center">Blast Radius</h1>

<p align="center"><b>Know what a change could break before you merge it.</b><br>
A cited, repeatable 0-100 risk score built from your Jira incident history, for people and for AI coding agents.<br>
Built on Atlassian Forge for Codegeist 2026.</p>

<p align="center">
  <a href="https://blastradius.luffyy.tech"><b>Website</b></a> ·
  <a href="INSTALL.md"><b>Install</b></a> ·
  <a href="#how-to-use-it"><b>How to use it</b></a> ·
  <a href="#model-context-protocol-mcp"><b>MCP</b></a> ·
  <a href="FEEDBACK.md"><b>Platform feedback</b></a> ·
  <a href="LICENSE"><b>MIT license</b></a>
</p>

<p align="center">
  <img src="docs/images/landing.png" width="860" alt="Blast Radius landing page: a 3D field of service blocks with incidents in hot pink">
</p>

---

## Contents

1. [The idea](#the-idea)
2. [The problem and the solution](#the-problem-and-the-solution)
3. [Who it is for](#who-it-is-for)
4. [What you see](#what-you-see)
5. [How it works](#how-it-works)
6. [The whole journey](#the-whole-journey)
7. [Sequence diagrams](#sequence-diagrams)
8. [Scoring rules](#scoring-rules)
9. [How to use it](#how-to-use-it)
10. [Model Context Protocol (MCP)](#model-context-protocol-mcp)
11. [The Rovo agent](#the-rovo-agent)
12. [Atlassian resources we used](#atlassian-resources-we-used)
13. [Architecture](#architecture)
14. [What is included and what is next](#what-is-included-and-what-is-next)
15. [Good to know](#good-to-know)
16. [Development](#development)
17. [Gallery](#gallery)

## The idea

A change can look small and still land on a service that failed twice last month. That history is in Jira, but nobody reads it before every merge, and an AI coding agent does not know it exists. The result is a familiar loop: ship, break, write a postmortem, forget, ship again.

Blast Radius closes the loop at the moment it matters, before the merge. Give it a work item and it answers three things:

1. **How risky is this?** A score from 0 to 100.
2. **Should I go ahead?** GO, CAUTION or NO-GO.
3. **Why?** Every incident reason links to its Jira issue, and every other reason names the rule it came from.

Four principles shape every decision in the app:

| Principle | What it means in practice |
| --- | --- |
| **Deterministic** | The score comes from fixed rules, not a model. The same input always gives the same answer, so a score can be argued with and trusted. |
| **Cited** | A number with no reason gets ignored. Each incident in the score links back to the Jira issue that earned the points. |
| **Agent-ready** | The same engine is a tool that AI coding agents can call, so a person and an agent always see the same answer. |
| **Contained** | Everything runs inside Atlassian. The app declares no external egress. The optional AI summary can describe a result but can never change it. |

```
        BEFORE                                  WITH BLAST RADIUS

  "Just a retry tweak."                    "Just a retry tweak."
           |                                        |
           v                                        v
      write code                             ask Blast Radius ---> 76 NO-GO
           |                                        |              3 incidents
           v                                        v              on payments
        merge                                split the change,
           |                                 add tests, then merge
           v
    3 a.m. incident
```

## The problem and the solution

### The problem

| # | What goes wrong today | Why it keeps happening |
| --- | --- | --- |
| 1 | **Incidents repeat.** A small change lands on a service that already failed last month. | The history is in Jira, but nobody looks at it at merge time. |
| 2 | **Risk is a feeling.** Reviewers rely on memory and gut instinct, and two people give two answers. | There is no shared, repeatable rule for how risky a change is. |
| 3 | **AI agents merge blind.** Coding agents write changes fast, but cannot see the incident history. | Agents only know the code in front of them, so more changes ship with the same blind spot. |

### The solution

| The problem | What Blast Radius does about it |
| --- | --- |
| Incidents repeat | Reads recent incidents on the same components and turns them into a **0-100 score and a GO, CAUTION or NO-GO verdict** before the merge |
| Risk is a feeling | Applies **fixed, readable rules**. The same input always gives the same answer, and every incident reason links to its Jira issue |
| AI agents merge blind | Exposes the same engine as an **MCP tool and a Rovo agent**, so an agent asks first and plans a smaller change when the answer is NO-GO |

<p align="center"><img src="docs/images/gallery/10-verdicts.png" width="760" alt="Three verdicts: checkout copy change 2 GO, auth token library change 35 CAUTION, payments retry refactor 76 NO-GO"></p>

## Who it is for

| You are | Blast Radius gives you |
| --- | --- |
| A developer about to open a pull request | A quick check of how risky the change is, and which past incidents say so |
| A reviewer or tech lead | A reason to ask for a split change or more tests, with links as evidence |
| An engineering manager | One repeatable rule set instead of gut feeling in release meetings |
| An AI coding agent | A tool it can call before editing, so it knows what the team already knows |

It works on any Jira site where incidents are recorded as work items with a component and a priority.

## What you see

**The panel on a Jira work item.** Score, verdict, ranked reasons with links, a recompute button, a pull request size simulator, and a button that opens the Rovo agent.

<p align="center"><img src="docs/images/jira-panel.png" width="520" alt="Jira panel showing 76 NO-GO with five cited reasons"></p>

The same result as text:

```
+--------------------------------------------------------------+
|  Blast Radius                                                |
|                                                              |
|   76   [ NO-GO ]                                             |
|                                                              |
|   +25  Open Sev-2 incident (3 days old)        ->  PAY-12    |
|   +18  Sev-1 incident 12 days ago              ->  PAY-10    |
|   +18  Sev-1 incident 21 days ago              ->  PAY-11    |
|   +10  Touches tier-1 component payments-svc                 |
|   + 5  Medium change (240 lines)                             |
|                                                              |
|   [ Recompute ]  [ Ask the Blast Radius agent ]              |
|   Changed lines [____] [ Simulate pull request ]             |
+--------------------------------------------------------------+
```

**The Rovo agent**, opened from that panel button, calls the same engine and answers with the cited result:

<p align="center"><img src="docs/images/rovo-agent.png" width="360" alt="Rovo chat with the Blast Radius agent quoting the risk reasons and the advice line"></p>

**The website** at [blastradius.luffyy.tech](https://blastradius.luffyy.tech) has a 3D landing page, an interactive scoring playground that uses the same rules as the app, and an agent guide.

## How it works

```
  WORK ITEM                 INCIDENT HISTORY              SCORE
 +-----------+            +--------------------+      +------------+
 | PAY-16    |   which    | type = Incident    |      |            |
 | component | ---------> | same component     | ---> |  76  NO-GO |
 | payments  |   part?    | last 90 days       |      |  + reasons |
 +-----------+            +--------------------+      +------------+
       |                                                    ^
       |         changed lines, linked issue, tier-1        |
       +----------------------------------------------------+
```

The blast radius itself: a change lands on one component, and only history that shares that component counts.

```
         checkout-web                                   auth-svc
         [  quiet   ]           . - ~ ~ ~ - .           [  quiet   ]
                            , '               ' ,
                          ,      payments-svc     ,
                         ,      +-----------+      ,
                         ,      |  CHANGE   |      ,
                          ,     +-----------+     ,
                           ,  PAY-10  PAY-11     ,
                             ,     PAY-12     , '
                                ' - , _ , - '
                           incidents inside the radius
```

How one score is added up:

```
  Sev-1, 12 days ago      18 x 1.0 = 18  --.
  Sev-1, 21 days ago      18 x 1.0 = 18  --+--  severity, capped at 54  = 36
  Sev-2, still open                                                     + 25
  tier-1 component                                                      + 10
  240 changed lines                                                     +  5
                                                                        ----
                                                                          76

  0 ----------- 30 ----------- 60 --------- 76 --------------- 100
  |     GO      |   CAUTION    |             ^      NO-GO        |
```

<p align="center"><img src="docs/images/gallery/04-score.png" width="760" alt="How the 76 adds up: one bar per reason"></p>

What happens inside every time a score is asked for:

```
  ask for PAY-16
       |
       v
  cached and fresh? ---- yes ----> show the cached result
       |
       no
       v
  read the item's components --> find incidents on them (last 90 days)
       |
       v
  add up fixed rules --> 76 --> pick the verdict --> NO-GO
       |
       v
  LLM summary switched on? -- yes --> add two sentences (score untouched)
       |
       v
  save to cache --> return score, verdict and every cited reason
```

## The whole journey

From a fresh Jira site to an agent that asks first:

```
 1. INSTALL            2. LOAD DATA           3. READ A SCORE         4. ASK FROM AN AGENT
 +-------------+       +---------------+      +----------------+      +------------------+
 | open the    |       | admin page:   |      | open the       |      | site admin turns |
 | install link| ----> | "Load sample  | ---> | payments item; | ---> | on the tool;     |
 | on your site|       |  data"        |      | panel shows    |      | agent calls      |
 +-------------+       +---------------+      | 76 NO-GO and   |      | assess_change_   |
                              |               | cited reasons  |      | risk, or you ask |
                              v               +--------+-------+      | the Rovo agent   |
                       project PAY, 6 incidents,        |              +--------+---------+
                       3 changes appear                 v                       |
                                                 recompute, or simulate          v
                                                 a bigger change size      same 76, plus one
                                                                           line of advice
```

## Sequence diagrams

**From the panel:**

```mermaid
sequenceDiagram
    actor Dev as Developer
    participant Panel as Jira panel
    participant Engine as assess()
    participant Jira as Jira REST
    participant Store as Forge storage

    Dev->>Panel: Open PAY-16
    Panel->>Engine: issueKey, changedLines (optional)
    Engine->>Store: Fresh cached result?
    Engine->>Jira: Read components and tier-1 marker
    Engine->>Jira: Search incidents on those components
    Jira-->>Engine: Priority, status, date
    Engine->>Engine: Apply fixed rules
    opt LLM summary switched on
        Engine->>Engine: Forge LLM writes two sentences
    end
    Engine->>Store: Cache the result
    Engine-->>Panel: Score, verdict, cited reasons
    Panel-->>Dev: 76 NO-GO, because of PAY-12, PAY-10, PAY-11
```

**From an AI agent over MCP:**

```mermaid
sequenceDiagram
    actor User
    participant Agent as AI coding agent
    participant MCP as Atlassian MCP endpoint
    participant Action as Forge action
    participant Engine as assess()

    User->>Agent: Refactor the payment retry logic
    Agent->>MCP: tools/call assess_change_risk(PAY-16)
    MCP->>Action: Run the action as the signed-in user
    Action->>Engine: Same scoring function as the panel
    Engine-->>Action: Score, verdict, reasons
    Action-->>MCP: Result plus one line of advice
    MCP-->>Agent: 76 NO-GO
    Agent-->>User: Plans smaller, tested steps first
```

## Scoring rules

An **incident** is a work item of type `Incident` that shares a component with the change. Its date is the `occurred-YYYY-MM-DD` label if present, otherwise the created date. Only the last 90 days count.

| Factor | Points |
| --- | --- |
| Sev-1 incident (priority Highest) | 18 |
| Sev-2 incident (priority High) | 9 |
| Sev-3 incident (priority Medium) | 3 |
| Age | 0-30 days x1.0, 31-60 days x0.6, 61-90 days x0.3 |
| Incident still open (replaces its severity points) | 25 |
| Any touched component is tier-1 (once) | 10 |
| 100-500 changed lines | 5 |
| More than 500 changed lines | 10 |
| No linked Jira issue | 15 |

- Each reason is rounded half up before adding.
- Severity points are capped at 54, the total at 100.
- **0-29 GO, 30-59 CAUTION, 60+ NO-GO.**

Mark a component tier-1 by putting `tier-1` in its description. The [scoring playground](https://blastradius.luffyy.tech/scoring.html) lets you try every factor.

## How to use it

**[Install on your Jira site](https://developer.atlassian.com/console/install/c0bc5b4d-bfaa-41d4-83ae-0fcc374a9e4e?signature=AYABeMNwhNgGyKxaM4jlhYr8UxMAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucB2Be6q5%2F9%2Bs29wBy%2BkQCR7AAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDFRdk%2F3LpVQLSXdt%2FwIBEIA78%2B31jIQCd8inlgtSBa8YnmlJYHxUbHV93oLiYPHQPfLjBunQ7i0yqoa3OjxXjeP6Ih6tWImzNwfp%2BrgAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgH6JmsCaGUTgG24SEN%2BoYEeAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMQsQ1%2FSWa1o%2FRWQnTAgEQgDt4GMqWkH2%2BB50r9crN4Ib21Iwx3fYyFBgycmAYBt8folCoxRP0u7ElqJvr%2B4xcryz7iiIk1h3nl7Q6PgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAVGP0q0bvSYt7RWOBjmdnNwAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAyCg17RGnPD%2Bq2IXhwCARCAO3OzaSdAioLLi1WCfFBtPBlqi03Ad%2Be2lw87St1iRZ9Mit%2BGXwXjIvBQRKkyotG8AQRnEa4oJc0fX8bXAgAAAAAMAAAQAAAAAAAAAAAAAAAAANUdk%2BXt6fZfODwz8%2FHbxWb%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADJXDCE%2Fi2hupH8pBpNnk%2BPx3gAo4oSqd42vky4Sv5bgmtCrQKrvtRqFStRJWKZrBn0t2BMgnMee1FQgL9JAqU3TBqc%3D&product=jira)**, then load the sample data. Full steps are in [INSTALL.md](INSTALL.md).

### 1. Install

```powershell
npm install
forge login
forge register blast-radius
forge deploy
forge install --site YOUR-SITE.atlassian.net --product jira
```

### 2. Load sample data

Jira settings > Apps > **Blast Radius** > **Load sample data**.

```
 press Load
     |
     +--> project PAY
     +--> components   payments-svc (tier-1)   auth-svc (tier-1)   checkout-web
     +--> 6 incidents  dated relative to today
     +--> 3 changes    payments change    auth change    checkout change
                             |                 |               |
                          76 NO-GO         35 CAUTION        2 GO
```

Jira assigns its own keys, and the admin page lists which key plays which role. On the reference site the first load gave PAY-1 to PAY-9. After removing the data and loading it again, the same roles moved to PAY-10 to PAY-18: payments change PAY-16, auth change PAY-17 and checkout change PAY-18, with the same scores 76, 35 and 2.

| Key | Role |
| --- | --- |
| PAY-10, PAY-11 | The two Sev-1 incidents on payments-svc |
| PAY-12 | The open Sev-2 incident on payments-svc |
| PAY-13, PAY-14, PAY-15 | The other three incidents |
| PAY-16 | The risky payments change (76 NO-GO) |
| PAY-17 | The auth change (35 CAUTION) |
| PAY-18 | The checkout copy change (2 GO) |

**Remove sample data** deletes those items again. It needs the Delete issues permission in the project.

### 3. Read a score in Jira

1. Open a work item.
2. If the panel is not shown, click the Apps button (squares with a plus) under the title and choose **Blast Radius**.
3. Read the score and open any cited incident.
4. Enter a number of changed lines and press **Simulate pull request** to see how size moves the score.
5. Press **Recompute** to skip the 5-minute cache.

### 4. Ask from an AI agent

See [Model Context Protocol](#model-context-protocol-mcp) and [The Rovo agent](#the-rovo-agent) below.

### 5. Optional AI summary

Turn on **LLM summary** on the admin page. It is off by default and never changes the score. It uses Forge LLMs, so the text is generated inside Atlassian.

## Model Context Protocol (MCP)

MCP is the open standard that lets an AI agent discover and call tools. Atlassian hosts an MCP endpoint for Forge apps, so a single manifest entry turns a Forge action into a tool that Claude Code, Cursor and other MCP clients can call, signed in as the user.

<p align="center"><img src="docs/images/mcp-flow.svg" width="900" alt="An AI coding agent calls the Atlassian MCP endpoint, which runs the Forge action assess_change_risk and returns the cited score"></p>

<p align="center"><img src="docs/images/gallery/05-mcp.png" width="760" alt="MCP overview with the Claude Code command"></p>

### How we used it

- One Forge **action**, `assess_change_risk`, is the whole tool. Its description tells the agent when to use it: before writing or merging a change.
- A **`rovo:mcp` module** lists that action under `tools`, so Atlassian publishes it at `https://mcp.atlassian.com/forge/<app-id>`.
- The action calls the **same `assess()` function** as the Jira panel. That is why the panel and the agent always agree.
- The reply is plain JSON: score, verdict, reasons with source keys, and a single `agentAdvice` line the agent can act on.

```yaml
modules:
  action:
    - key: assess_change_risk
      name: Assess change risk
      function: assess-action
      actionVerb: GET
      inputs:
        issueKey: { title: Issue key, type: string, required: true }
  rovo:mcp:
    - key: blast-radius-mcp
      name: Blast Radius
      tools:
        - assess_change_risk
```

### Turn it on and connect a client

1. **Site admin:** Atlassian Administration > Apps > Sites > your site > Connected apps > Blast Radius. Turn on external MCP access, then the `assess_change_risk` tool. The tool stays off until an admin enables it.
2. **Claude Code:**

```powershell
claude mcp add --transport http blast-radius https://mcp.atlassian.com/forge/<APP-ID>
claude mcp login blast-radius
```

3. Ask: `Before refactoring the payment retry logic in PAY-16, call assess_change_risk and plan accordingly.`

```
  you:   "refactor the payment retry logic"
            |
            v
  agent  --- assess_change_risk(PAY-16) --->  Blast Radius
            |                                       |
            |<--- 76 NO-GO, "split the change" -----+
            v
  agent plans smaller, tested steps
```

The tool returns the panel's data plus one line of advice:

```json
{
  "issueKey": "PAY-16",
  "score": 76,
  "verdict": "NO-GO",
  "reasons": [
    { "points": 25, "label": "Open Sev-2 incident (3 days old)", "sourceKey": "PAY-12", "component": "payments-svc" }
  ],
  "llmUsed": false,
  "agentAdvice": "NO-GO: 3 recent incidents on payments-svc; split the change or add tests before merging."
}
```

In our run, Claude Code called the tool, read the NO-GO, did not start the refactor, and asked whether to split the change, add tests or wait for the open incident.

## The Rovo agent

The same engine is also a **Rovo agent** named Blast Radius.

1. Open a seeded work item.
2. Click the Apps button under the title and choose **Blast Radius**.
3. Press **Ask the Blast Radius agent**. Rovo opens with this agent selected and a ready prompt.
4. The agent calls the action and answers with the score, the verdict, each reason with its source key, and the advice line.
5. Ask a follow-up in the same chat, for example `Which changes are suspect for incident PAY-12?`. A second action lists recent work items on the same components as an incident, as candidates and not a proven cause.

Plain **Ask Rovo** uses Rovo's own agent and answers from its own knowledge. Use the panel button to get this app's score. Start a new chat after an upgrade, because an open chat keeps the old action list.

## Atlassian resources we used

| Resource | How Blast Radius uses it |
| --- | --- |
| **Forge platform** | The whole app runs on Atlassian infrastructure: functions, storage, UI and tools. No servers of ours. |
| **`jira:issuePanel` + UI Kit** | The score panel on every work item, built with `@forge/react`. |
| **`jira:adminPage`** | Sample data, tier-1 help and the LLM switch. |
| **Forge resolvers + `@forge/bridge`** | The panel and admin page call backend functions. The bridge also opens Rovo from the panel button. |
| **`action`** | Three actions on one engine: `assess_change_risk` for MCP, an agent version with an optional input so Rovo calls it reliably, and `list-suspect-changes`. |
| **`rovo:mcp`** | Publishes `assess_change_risk` as an MCP tool at the Atlassian-hosted endpoint. |
| **`rovo:agent`** | The Blast Radius agent, with its prompt, conversation starters and actions. |
| **Forge LLMs (`llm` module)** | The optional two-sentence summary, generated inside Atlassian. |
| **Forge storage (`@forge/kvs`)** | Cached results with a one-hour expiry, sample-data map, settings and simulated pull request sizes. |
| **Jira REST API** | Issues, components, project, issue types and the JQL search that finds incidents. Called as the signed-in user so Jira permissions apply. |
| **Connected apps (Atlassian admin)** | The switch an admin uses to allow an agent to call the tool. |
| **Developer console** | App registration, distribution and the sharing link used for the install. |
| **Forge CLI** | `register`, `deploy`, `install`, `lint`, `logs` for development and for confirming real calls. |

Permissions requested, and why:

| Scope | Why |
| --- | --- |
| `read:jira-work` | Read work items, components and incidents to score them |
| `write:jira-work` | Create and remove the sample incidents and changes |
| `manage:jira-project` | Create the sample project and its components |
| `manage:jira-configuration` | Add the `Incident` work item type if a site lacks it |
| `storage:app` | Cache results and keep settings |

There are no external fetch permissions. Nothing leaves Atlassian.

We also wrote up a real platform problem we ran into, with a proposed fix, in [FEEDBACK.md](FEEDBACK.md).

## Architecture

<p align="center"><img src="docs/images/gallery/07-architecture.png" width="760" alt="One scoring engine behind the Jira panel, the admin page and AI agents, inside Atlassian Forge with no external egress"></p>

The same picture as text:

```
  +------------------+     +------------------+     +---------------------+
  | Jira issue panel |     | Admin page       |     | AI agent (MCP)      |
  | UI Kit           |     | seed / settings  |     | Rovo action / agent |
  +--------+---------+     +--------+---------+     +----------+----------+
           |                        |                          |
           +------ resolvers -------+                       actions
                        |                                      |
                        +------------------+-------------------+
                                           v
                                  +-----------------+
                                  |  engine/assess  |
                                  +--------+--------+
                         +-----------------+-----------------+
                         v                 v                 v
                    engine/jira       engine/score       engine/llm
                    (Jira REST)       (pure rules)       (optional)
```

```
manifest.yml        Forge modules and scopes
src/engine/         score, Jira access, assess, advice, summary
src/resolvers/      panel and admin backends
src/actions/        Rovo actions and MCP tool handler
src/seed/           sample data
src/frontend/       UI Kit screens
site/               landing page, scoring playground, agent guide
docs/images/        screenshots and the MCP diagram
```

The scoring engine is pure TypeScript with no Forge imports, so the rules are unit-tested on their own.

## What is included and what is next

**Included and working on a live Jira site**

- Jira issue panel with score, verdict, cited reasons, recompute and a pull request size simulator
- One-click sample data, removal and reload
- MCP tool `assess_change_risk`, called from Claude Code with the same scores as the panel
- Rovo agent opened from the panel, plus a suspect changes action
- Optional Forge LLM summary that never changes the score
- Interactive scoring playground and agent guide on the website

**On the roadmap**

- A Bitbucket pull request card and merge check showing the same result
- Teamwork Graph reads for linked issues
- More install testing across different Jira sites

## Good to know

- A result is reused for 5 minutes and expires after an hour. Press **Recompute** for a fresh one.
- Up to 20 components per item and 100 incidents per 10 components are read, and the result says when it is partial.
- Scores are as good as the incidents recorded with a component and a priority.
- Incident ages move with the calendar, so "days old" in the reasons grows each day while the rules stay the same.

## Development

```powershell
npm test            # unit tests
npm run typecheck   # TypeScript
forge lint          # manifest checks
```

The website is static. Open `site/index.html` in a browser.

## Gallery

| | |
| --- | --- |
| ![Overview](docs/images/gallery/01-hero.png) | ![Landing page](docs/images/gallery/02-landing.png) |
| ![Jira panel](docs/images/gallery/03-panel.png) | ![How a score adds up](docs/images/gallery/04-score.png) |
| ![MCP](docs/images/gallery/05-mcp.png) | ![Rovo agent](docs/images/gallery/06-rovo.png) |
| ![Architecture](docs/images/gallery/07-architecture.png) | ![Scoring playground](docs/images/gallery/08-playground.png) |
| ![Agent guide](docs/images/gallery/09-agents.png) | ![Verdicts](docs/images/gallery/10-verdicts.png) |

## License

[MIT](LICENSE). The three.js file in `site/public/vendor/` keeps its own license (`three.LICENSE.txt`).
