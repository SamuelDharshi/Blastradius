# Install Blast Radius

> Status: verified on one development site (panel, MCP tool, Rovo agent, remove and reload). A fresh install on a second site has not been tested. See PROGRESS.md.

## Quick install (judges start here)

Short link: https://blastradius.luffyy.tech/install (it redirects to the install page below).

**[Install Blast Radius on your Jira site](https://developer.atlassian.com/console/install/c0bc5b4d-bfaa-41d4-83ae-0fcc374a9e4e?signature=AYABeMNwhNgGyKxaM4jlhYr8UxMAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucB2Be6q5%2F9%2Bs29wBy%2BkQCR7AAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDFRdk%2F3LpVQLSXdt%2FwIBEIA78%2B31jIQCd8inlgtSBa8YnmlJYHxUbHV93oLiYPHQPfLjBunQ7i0yqoa3OjxXjeP6Ih6tWImzNwfp%2BrgAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgH6JmsCaGUTgG24SEN%2BoYEeAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMQsQ1%2FSWa1o%2FRWQnTAgEQgDt4GMqWkH2%2BB50r9crN4Ib21Iwx3fYyFBgycmAYBt8folCoxRP0u7ElqJvr%2B4xcryz7iiIk1h3nl7Q6PgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAVGP0q0bvSYt7RWOBjmdnNwAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAyCg17RGnPD%2Bq2IXhwCARCAO3OzaSdAioLLi1WCfFBtPBlqi03Ad%2Be2lw87St1iRZ9Mit%2BGXwXjIvBQRKkyotG8AQRnEa4oJc0fX8bXAgAAAAAMAAAQAAAAAAAAAAAAAAAAANUdk%2BXt6fZfODwz8%2FHbxWb%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADJXDCE%2Fi2hupH8pBpNnk%2BPx3gAo4oSqd42vky4Sv5bgmtCrQKrvtRqFStRJWKZrBn0t2BMgnMee1FQgL9JAqU3TBqc%3D&product=jira)** (you need to be the site admin). Then continue from step 1. Skip step 0.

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

**Remove sample data** needs the Delete issues permission in that project. If it says 403, open Project settings > Permissions and grant Delete issues to Any logged in user (or your own account), then try again.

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

## 5. Ask the Rovo agent

Open a seeded work item, click the Apps button under the title, choose **Blast Radius**, then press **Ask the Blast Radius agent**. Rovo opens with our agent selected and calls the action. Start a new chat from that button after any upgrade, because an old chat keeps the old action list. Ask "Which changes are suspect for incident <incident key>?" for the candidate list.

Plain **Ask Rovo** uses Rovo's own agent and gives its own answer, not our score.
