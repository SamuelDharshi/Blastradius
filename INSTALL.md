# Install Blast Radius

> Status: run on a development install; a fresh second-site install has not been tested. See PROGRESS.md.

## 0. Developer setup (first time only)

Run in PowerShell, from the project folder. `forge --version` must show the Atlassian CLI (a number such as 14.2.0), not Foundry.

```powershell
npm install
forge login                       # email + API token from id.atlassian.com/manage-profile/security/api-tokens
forge register blast-radius       # writes your app id into manifest.yml
forge deploy
forge install --site YOUR-SITE.atlassian.net --product jira
```

## 1. Enable the MCP tool (site admin, do this first)

Atlassian Administration > Apps > Sites > your site > Connected apps > Blast Radius: turn on external MCP access, then the `assess_change_risk` tool.

## 2. Load sample data

Jira settings > Apps > Blast Radius > **Load sample data**. It creates the `PAY` project (or uses the key you enter) with components, incidents and work items. Jira assigns the real keys; the page lists which key plays which role. If project creation is refused, create a company-managed software project yourself and enter its key.

## 3. Five-step test

Open each work item listed on the admin page and find the Blast Radius panel. If it is not shown, click the Apps button (squares with a plus) under the title and choose **Blast Radius**.

| Step | Do | Expect |
| --- | --- | --- |
| 1 | Open the PAY-311 role | NO-GO 76, five reasons |
| 2 | Open the AUTH-45 role | CAUTION 35 |
| 3 | Open the WEB-90 role | GO 2 |
| 4 | On PAY-311, simulate a pull request of 600 lines | NO-GO 81; set it back to 240 |
| 5 | Turn the LLM summary on and recompute | Same scores, plus a summary |

Scores assume you test on the day you seed. Incidents age, so re-seed to refresh the dates.

## 4. Call it from Claude Code

The app id is the last part of `app.id` in `manifest.yml`.

```powershell
claude mcp add --transport http blast-radius https://mcp.atlassian.com/forge/APP-ID
```

In a normal terminal run `claude mcp login blast-radius`, pick your site and accept. Then start `claude` and ask: "Use assess_change_risk on <real PAY-311 key>."
