# Blast Radius

**Know what a change could break before you merge it.**

## Inspiration

A change that looks small can land on a service that broke twice last month. That history is in Jira, but nobody reads it before every merge, and an AI coding agent does not know it exists.

## What it does

Blast Radius scores the risk of changing a Jira work item from 0 to 100 and returns a verdict: **GO**, **CAUTION** or **NO-GO**. It looks at recent incidents on the same components, whether any are still open, whether a component is tier-1, and the size of the change. Every point names its source.

It shows up in two places, both backed by the same engine:

- **Jira issue panel:** score, verdict and cited reasons, with links to the incidents.
- **MCP tool `assess_change_risk`:** AI coding agents such as Claude Code can ask for the score before writing code.

The score is deterministic. An optional Forge LLM summary, off by default, can describe the result but cannot change it.

## How we built it

Atlassian Forge with UI Kit, TypeScript, the Jira REST API, Forge key-value storage, `rovo:mcp` and Forge LLMs. The scoring engine is pure TypeScript with no Forge imports and is covered by unit tests. The app declares no external egress.

One button seeds a demo project with incidents and three changes that score NO-GO 76, CAUTION 35 and GO 2.

## Challenges

- Jira cannot backdate an issue's creation date, so demo incidents carry an `occurred-YYYY-MM-DD` label.
- Jira components have no labels, so tier-1 is marked in the component description.
- Seeding runs one step per call to stay inside function time limits.

## Accomplishments

The panel and an external MCP client return the same scores for all three demo changes, and turning on the LLM summary leaves the score unchanged.

## What we learned

For a risk gate, people and agents need to see why. A cited, repeatable score is easier to act on than a general opinion about risk.

## What's next

A Bitbucket pull request card and merge check, and listing suspect changes for a new incident.

## Built with

forge, typescript, jira, rovo, mcp, react, vitest
