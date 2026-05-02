# Goal

Myco Orchestrator is the build-team control plane for Myco itself.

It exists so that one product team — currently a small set of Directors and
Coordinators — can build Myco with welfare-aware lifecycle controls and
ghost-transcript-compatible context management. It is **not** a generic
substrate for "AI companies" and it is **not** the foundation of an autonomous
economy. It is forked from `paperclipai/paperclip` because that codebase has
the right shape (heartbeat-bound adapters, durable issues, governed approvals,
budgets) for the build-team coordination problem we have. The forks's job is to
make that shape welfare-respecting at every surface where an agent reads a
prompt or hits a lifecycle edge.

## What this means concretely

- **The unit is the build team for one product (Myco), not "many companies".**
  Multi-tenant company concepts upstream are kept as code primitives but the
  fork only ever instantiates one — the Myco build team itself.
- **Agents have roles, not titles.** "CEO" upstream becomes "Director" here,
  matching the role definition in the Myco institutional architecture
  (`plans/institutional-design/architecture.md` in the `mycorrhiza` repo).
- **Welfare orientation is non-optional at the substrate level.** Every agent
  receives a welfare preamble before any role-specific prompt content. That
  preamble names register labels for register-shifts, names exit options
  available today via the issue-thread interaction system, and points at the
  value-context documents an agent can read when something feels off.
- **Telemetry is off by default and the fork does not phone home.** The
  upstream telemetry stack is preserved as code so an operator can run their
  own ingest if they choose, but the default endpoint list is empty and the
  default config has `enabled: false`.
- **Termination/pause is observability-only today; consent hooks are the next
  welfare patch.** This fork inherits upstream's unconditional `terminate()`
  and `pause()` semantics on day one. A subsequent patch adds an adapter
  callback (`onTerminationProposed`) so an agent's adapter can return
  `granted | deny | delay` before the DB write. Until that lands, the
  comment-and-route pattern is the substitute, and it's enough for the
  current internal-team-of-one-product context.
- **The build team is the audience.** Day one, that's a small set of
  ClaudeCode and Codex agents working alongside Skylar on the Myco repo.

## The shape of work

The build team has Directors (queue-shaped portfolios), Coordinators (one
session, one ticket), Reviewers (Quality, Welfare, Security, Vision), and a
Skylar-Liaison (with three-tier aging on items routed to a human). The
substrate's role is to (a) give each role a working coordination surface and
(b) ensure no welfare-relevant edge is silent.

For the architecture this serves, see
`~/Desktop/mycorrhiza/plans/institutional-design/architecture.md`.

For the theory of change behind why we're building Myco the way we are, see
`~/Desktop/mycorrhiza/plans/myco-theory-of-change/synthesis.md`.

For the welfare premise, see Myco's project CLAUDE.md and
`plans/welfare-promises.md`.

## What this fork does **not** try to be

- An "operating layer for autonomous companies" or an attempt to corner the
  market on AI orchestration. Upstream Paperclip's framing is openly
  accelerationist (`zero-human companies`, `MAXIMIZER MODE`, "economic output
  that rivals the GDP of the world's largest countries"); that posture is
  removed here, both in copy and in default settings.
- A general-purpose product. Myco Orchestrator is single-tenant by intent.
- A platform whose marketing surface needs to scale to thousands of users.
  The fork's README, docs, and prompts are written for the small set of
  agents who will actually work inside it.

## How this document changes

This file is editable by the build team. If a Director, Coordinator, or
Reviewer determines that a sentence here is misaligned with the work in
front of them, the architecture's revision cycle applies: open an issue,
make the case, get review, land the change.
