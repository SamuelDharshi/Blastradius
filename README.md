<p align="center">
  <img src="site/public/logo.svg" width="96" height="96" alt="Blast Radius logo">
</p>

<h1 align="center">Blast Radius</h1>

<p align="center"><b>Know what a change could break before you merge it.</b><br>
A cited, repeatable 0-100 risk score built from Jira incident history, for people and AI coding agents.<br>
Built on Atlassian Forge for Codegeist 2026.<br>
<a href="https://blastradius.luffyy.tech"><b>blastradius.luffyy.tech</b></a></p>

<p align="center">
  <img src="docs/images/landing.png" width="860" alt="Blast Radius landing page: a 3D field of service blocks with incidents in hot pink">
</p>

---

## Contents

[The idea](#the-idea) · [Who it is for](#who-it-is-for) · [What you see](#what-you-see) · [How it works](#how-it-works) · [The whole journey](#the-whole-journey) · [Sequence diagram](#sequence-diagram) · [Scoring rules](#scoring-rules) · [How to use it](#how-to-use-it) · [Troubleshooting](#troubleshooting) · [Architecture](#architecture) · [What is verified](#what-is-verified) · [Development](#development)

## The idea

A change can look small and still land on a service that failed twice last month. That history is in Jira, but nobody reads it before every merge, and an AI coding agent does not know it exists.

Blast Radius reads it for you. Give it a work item and it answers three things:

1. **How risky is this?** A score from 0 to 100.
2. **Should I go ahead?** GO, CAUTION or NO-GO.
3. **Why?** Every incident reason links to its Jira issue, and every other reason names the rule it came from.

The score comes from fixed rules, not from a model. The same input gives the same answer. An optional AI summary can describe the result but cannot change it.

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

## Who it is for

| You are | Blast Radius gives you |
| --- | --- |
| A developer about to open a pull request | A quick check of how risky the change is, and which past incidents say so |
| A reviewer or tech lead | A reason to ask for a split change or more tests, with links as evidence |
| An engineering manager | One repeatable rule set instead of gut feeling in release meetings |
| An AI coding agent | A tool it can call before editing, so it knows what the team already knows |

It works on any Jira site where incidents are recorded as work items with a component and a priority.

## What you see

The panel on a Jira work item:

<p align="center"><img src="docs/images/jira-panel.png" width="520" alt="Jira panel showing 76 NO-GO with five cited reasons"></p>

The same result as text:

```
+--------------------------------------------------------------+
|  Blast Radius                                                |
|                                                              |
|   76   [ NO-GO ]                                             |
|                                                              |
|   +25  Open Sev-2 incident (3 days old)        ->  PAY-3     |
|   +18  Sev-1 incident 12 days ago              ->  PAY-1     |
|   +18  Sev-1 incident 21 days ago              ->  PAY-2     |
|   +10  Touches tier-1 component payments-svc                 |
|   + 5  Medium change (240 lines)                             |
|                                                              |
|   [ Recompute ]    Changed lines [____] [ Simulate PR ]      |
+--------------------------------------------------------------+
```

## How it works

```
  WORK ITEM                 INCIDENT HISTORY              SCORE
 +-----------+            +--------------------+      +------------+
 | PAY-7     |   which    | type = Incident    |      |            |
 | component | ---------> | same component     | ---> |  76  NO-GO |
 | payments  |   part?    | last 90 days       |      |  + reasons |
 +-----------+            +--------------------+      +------------+
       |                                                    ^
       |      changed lines, linked issue, tier-1           |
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
                           ,   PAY-1   PAY-2     ,
                             ,      PAY-3     , '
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

## The whole journey

From a fresh Jira site to an agent that asks first:

```
 1. INSTALL            2. LOAD DATA           3. READ A SCORE         4. ASK FROM AN AGENT
 +-------------+       +---------------+      +----------------+      +------------------+
 | open the    |       | admin page:   |      | open PAY-7     |      | site admin turns |
 | install link| ----> | "Load sample  | ---> | panel shows    | ---> | on the tool,     |
 | on your site|       |  data"        |      | 76 NO-GO and   |      | agent calls      |
 +-------------+       +---------------+      | cited reasons  |      | assess_change_   |
                              |               +--------+-------+      | risk             |
                              v                        |              +--------+---------+
                       project PAY, 6 incidents,       v                       |
                       3 changes appear         press Recompute or             v
                                                simulate a bigger         same 76, plus one
                                                change size               line of advice
```

What happens inside every time a score is asked for:

```
  ask for PAY-7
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

## Sequence diagram

```mermaid
sequenceDiagram
    actor Dev as Developer or AI agent
    participant Surface as Jira panel / MCP tool
    participant Engine as assess()
    participant Jira as Jira REST
    participant Store as Forge storage

    Dev->>Surface: Assess PAY-7
    Surface->>Engine: issueKey, changedLines (optional)
    Engine->>Jira: Read components and tier-1 marker
    Engine->>Store: Read stored change size
    Engine->>Jira: Search incidents on those components
    Jira-->>Engine: Priority, status, date
    Engine->>Engine: Apply fixed rules
    opt LLM summary switched on
        Engine->>Engine: Forge LLM writes two sentences
    end
    Engine->>Store: Cache the result
    Engine-->>Surface: Score, verdict, cited reasons
    Surface-->>Dev: 76 NO-GO, because of PAY-3, PAY-1, PAY-2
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

Mark a component tier-1 by putting `tier-1` in its description.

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
 press Seed
     |
     +--> project PAY
     +--> components   payments-svc (tier-1)   auth-svc (tier-1)   checkout-web
     +--> 6 incidents  dated relative to today
     +--> 3 changes    PAY-311        AUTH-45        WEB-90
                          |              |              |
                       76 NO-GO     35 CAUTION        2 GO
```

Jira assigns its own keys. The admin page lists which key plays which role. On the reference site they were these after the first load (the examples and screenshots in this README use them):

| Key | Role |
| --- | --- |
| PAY-1, PAY-2 | The two Sev-1 incidents on payments-svc |
| PAY-3 | The open Sev-2 incident on payments-svc |
| PAY-4, PAY-5, PAY-6 | The other three incidents |
| PAY-7 | The risky payments change (76 NO-GO) |
| PAY-8 | The auth change (35 CAUTION) |
| PAY-9 | The checkout copy change (2 GO) |

After removing and loading again, the same roles moved to PAY-10 to PAY-18, with the payments change at PAY-16, the auth change at PAY-17 and the checkout change at PAY-18, and the scores were again 76, 35 and 2.

Incident ages move with the calendar, so the "days old" in reasons grow each day while the rules stay the same.

### 3. Read a score in Jira

1. Open a work item.
2. If the panel is missing, click the Apps button under the title and choose **Blast Radius**.
3. Read the score and open any cited incident.
4. Enter a number of changed lines and press **Simulate pull request** to see how size moves the score.
5. Press **Recompute** to skip the 5-minute cache.

### 4. Let an AI agent ask first

A site admin turns on the app's tools under **Connected apps**. Then:

```powershell
claude mcp add --transport http blast-radius https://mcp.atlassian.com/forge/<APP-ID>
claude mcp login blast-radius
```

Ask: `Use assess_change_risk on PAY-7 before changing the retry logic.`

```
  you:   "refactor the payment retry logic"
            |
            v
  agent  --- assess_change_risk(PAY-7) --->  Blast Radius
            |                                     |
            |<--- 76 NO-GO, "split the change" ---+
            v
  agent plans smaller, tested steps
```

The tool returns the panel's data plus one line of advice:

```json
{
  "issueKey": "PAY-7",
  "score": 76,
  "verdict": "NO-GO",
  "reasons": [{ "points": 25, "label": "Open Sev-2 incident (3 days old)", "sourceKey": "PAY-3", "component": "payments-svc" }],
  "llmUsed": false,
  "agentAdvice": "NO-GO: 3 recent incidents on payments-svc; split the change or add tests before merging."
}
```

### Ask the Rovo agent

Open a work item, click the **Apps** icon under the title and choose **Blast Radius**. Then press **Ask the Blast Radius agent** at the bottom of the panel. Rovo opens with the Blast Radius agent selected and a ready prompt. The agent calls the action and reports the score, the verdict and each reason with its source key.

Opening Rovo through **Ask Rovo** without choosing this agent gives Rovo's own answer, which is not our score.

### Ask which changes are suspect for an incident

In the same Rovo chat, ask: `Which changes are suspect for incident PAY-12?` The agent lists recent work items, other than incidents, on the same components, newest first. It is a list of candidates, not a finding of cause.

### 5. Optional AI summary

Turn on **LLM summary** on the admin page. It is off by default and never changes the score.

## Troubleshooting

| Problem | What to do |
| --- | --- |
| No Blast Radius panel on a work item | Click the Apps button under the title and choose **Blast Radius** |
| Score looks old | Press **Recompute**. A result is reused for 5 minutes |
| Remove sample data says 403 | Your account needs the Delete issues permission in the sample project. Grant it under Project settings > Permissions, then try again |
| Score ignores incidents you expected | The work item needs a component, and the incidents need the same component and a priority. Without a component only size and linked-issue factors apply, and the result says so |
| The agent cannot see the tool | A site admin must switch the app's tools on under **Connected apps**, then log in again from your client |
| No AI summary appears | Turn on **LLM summary** on the admin page, then press **Recompute** |
| Ages in the reasons differ from the screenshots | Ages are computed from today's date, so they change daily |

## Architecture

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
src/actions/        Rovo action and MCP tool handler
src/seed/           demo data
src/frontend/       UI Kit screens
site/               landing page, scoring playground, agent guide
```

The app declares no external egress. Data stays in Jira and Forge storage.

## What is verified

| Part | State on a live Jira site |
| --- | --- |
| Jira panel, seeded scores 76 / 35 / 2 | Verified |
| MCP tool from Claude Code, same scores | Verified |
| LLM summary, score unchanged | Verified |
| Rovo agent: opened from the panel button, called the action and returned the cited 76 for PAY-16 | Verified |
| Remove sample data, then load again (needs the Delete issues permission in the project) | Verified |
| Suspect changes action in the Rovo agent: Rovo called it for PAY-12 and the function returned with no error logged | Verified |
| Fresh install on a second site | Not tested |

Not built: Bitbucket pull request card and merge check, Teamwork Graph reads.

**Limitations**

- Cached results (5 minutes) are shared per work item, so a viewer may see incident keys they cannot open.
- Up to 20 components per item and 100 incidents per 10 components are read. The result says when it is partial.
- Scores are only as good as the incidents recorded with a component and a priority.

See [FEEDBACK.md](FEEDBACK.md) for a platform problem we ran into and a proposed fix.

## Development

```powershell
npm test            # unit tests
npm run typecheck   # TypeScript
forge lint          # manifest checks
```

The website is static. Open `site/index.html` in a browser.

## License

[MIT](LICENSE). The three.js file in `site/public/vendor/` keeps its own license (`three.LICENSE.txt`).
