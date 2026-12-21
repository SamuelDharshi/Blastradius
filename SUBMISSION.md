# Blast Radius

**Know what a change could break before you merge it.**

## Inspiration

A change that looks small can land on a service that broke twice last month. That history is in Jira, but nobody reads it before every merge, and an AI coding agent does not know it exists.

## What it does

Blast Radius scores the risk of changing a Jira work item from 0 to 100 and returns a verdict: **GO**, **CAUTION** or **NO-GO**. It looks at recent incidents on the same components, whether any are still open, whether a component is tier-1, and the size of the change. Every incident reason links to its source work item, and the other reasons name the rule they come from.

It shows up in three places, all backed by the same engine:

- **Jira issue panel:** score, verdict and cited reasons, with links to the incidents.
- **MCP tool `assess_change_risk`:** AI coding agents such as Claude Code can ask for the score before writing code.
- **Rovo agent:** the Blast Radius agent, opened from the panel, calls the same action and answers with the cited score. It can also list recent changes on the same components as an incident, as candidates and not a proven cause.

The score is deterministic. An optional Forge LLM summary, off by default, can describe the result but cannot change it.

## How we built it

Atlassian Forge with UI Kit, TypeScript, the Jira REST API, Forge key-value storage, `rovo:mcp`, a Rovo agent with two actions, and Forge LLMs. The scoring engine is pure TypeScript with no Forge imports and is covered by unit tests. The app declares no external egress.

One button seeds a sample project with incidents and three changes that score NO-GO 76, CAUTION 35 and GO 2.

## Challenges

- Jira cannot backdate an issue's creation date, so sample incidents carry an `occurred-YYYY-MM-DD` label.
- Jira components have no labels, so tier-1 is marked in the component description.
- Seeding runs one step per call to stay inside function time limits.

## Accomplishments

The panel and an external MCP client return the same scores for all three sample changes (76, 35 and 2), the Rovo agent returns the same cited 76, and turning on the LLM summary leaves the score unchanged. Removing the sample data and loading it again also works on a live site.

## What we learned

For a risk gate, people and agents need to see why. A cited, repeatable score is easier to act on than a general opinion about risk.

## What's next

A Bitbucket pull request card and merge check, and a Teamwork Graph read. Neither is built yet. A fresh install on a second Jira site has not been tested.

## Built with

forge, typescript, jira, rovo, mcp, react, vitest

License: MIT.

An app challenge we hit: a Rovo action with a required input was never called, with no error shown. We wrote that up in FEEDBACK.md.
