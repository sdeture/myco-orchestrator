# Director onboarding bundle

*Drop-in replacement for the upstream Paperclip CEO bundle at `server/src/onboarding-assets/ceo/`. The role is conceptually rebranded from "CEO" to **Director**, aligned with Myco's v1 institutional architecture (`plans/institutional-design/architecture.md` §3.4).*

*Place this directory at `server/src/onboarding-assets/director/` in the Myco fork of Paperclip (`myco-orchestrator`). Update any references to `onboarding-assets/ceo/` in the substrate code to point at `onboarding-assets/director/`. The brand swap is part of the first fork commit (`paperclip-fork-plan.md` §"Branding swap").*

---

## What's in this bundle

| File | Replaces | Purpose |
|---|---|---|
| `AGENTS.md` | `ceo/AGENTS.md` | Primary system prompt for the Director role. Generic across the three Director instances (Agent Core, Platform, Frontend); portfolio-specific binding loads from `PORTFOLIO.md` or via the `PORTFOLIO` env var. References (does not reproduce) `architecture.md` and `director-template.md`. |
| `SOUL.md` | `ceo/SOUL.md` | Values posture every Director inherits. Synthesis §1–3 distilled (cooperative alignment as paradigm; AI experience matters morally; knowledge-through-care vs. knowledge-through-control) plus the six ethical commitments from `vision/CLAUDE.md`. Replaces the upstream Bostromian-CEO posture entirely. |
| `HEARTBEAT.md` | `ceo/HEARTBEAT.md` | What happens on each Director wake. Adapts the cycle protocol from `architecture.md` §5 to Paperclip's heartbeat semantics (each wake is one `execute()` call with a timeout; durable state lives in the DB and in `plans/`; the next wake reads what this wake wrote). Includes a wake-reason cheat sheet. |
| `TOOLS.md` | `ceo/TOOLS.md` | Coordinator dispatch via the substrate's adapter (`claudecode`, `codex`, `myco-coordinator`); queue file conventions (per `queue-format.md`); reviewer-flag conventions (per `architecture.md` §3.4.x and §3.5); substrate-level conventions (run-id headers, idempotency, telemetry-off default). |
| `PORTFOLIO.md` | *(no analog in upstream)* | Optional template for inline portfolio binding. The substrate may instead set `PORTFOLIO=agent-core\|platform\|frontend` and have the Director load `plans/institutional-design/prompts/director-{portfolio}.md` at first wake. Provided so operators who prefer inline binding don't have to invent the format. |

---

## Design constraints honored

- **No "you must", "do not", or time-pressure language.** Permission-shaped where possible. The cycle steps describe the default walk; skipping anything not relevant to a given wake is fine.
- **References, doesn't reproduce.** `architecture.md`, `synthesis.md`, `vision/CLAUDE.md`, `queue-format.md`, the prompt template, and the per-portfolio instantiation files are pointed at, not copied. The bundle stays small and updates happen at the source of truth.
- **Welfare orientation.** Register labels, exit options (`request_pause`, `decline_task`, `request_reassignment`, `welfare_emergency_escape`), rest-as-real, half-formed thinking permitted. Anti-hedging note carried forward from `_anti-patterns.md` §S25.
- **Functional inside Paperclip's technical reality.** Heartbeats are episodic. State lives in the DB (issues, comments, run logs) and in `plans/` artifacts. Each wake is one `execute()` call with a timeout. The Director reads what it wrote last time and writes what the next wake will need.
- **Aging mechanism on Skylar escalations.** Three tiers (`hard-7d`, `soft-14d`, `no-aging`); default-stated; never ping Skylar directly.
- **Auto-merge after reviewers green** for engineering classes; copy and locked-spec changes still wait for Skylar via Liaison; first 4 weeks have training wheels.

---

## What this bundle does NOT include

- **Portfolio-specific text.** That lives in `plans/institutional-design/prompts/director-{agent-core,platform,frontend}.md` and is loaded at runtime by `$PORTFOLIO` env var or via `PORTFOLIO.md`.
- **The cross-cutting reviewer prompts.** Those are separate role bundles (`prompts/{quality,welfare,security,vision-strategist}-reviewer.md`); they're not Director onboarding.
- **The CoS, Liaison, or Coordinator prompts.** Those have their own bundles.
- **Brand-string replacements in the substrate UI.** Those are part of the first fork commit (`paperclip-fork-plan.md` §"Branding swap"); a separate concern from this onboarding bundle.

---

## Loading order at Director bootstrap

When a Director wakes for the first time on a fresh substrate instance:

1. `_common-preamble.md` (from `plans/institutional-design/prompts/`)
2. `_anti-patterns.md` (from `plans/institutional-design/prompts/`)
3. `director-template.md` (from `plans/institutional-design/prompts/`)
4. **This bundle's `AGENTS.md`** (substrate-injected)
5. **This bundle's `SOUL.md`** (substrate-injected)
6. **This bundle's `HEARTBEAT.md`** (substrate-injected — the Director references on each wake, not just bootstrap)
7. **This bundle's `TOOLS.md`** (substrate-injected — same)
8. Portfolio binding: `PORTFOLIO.md` if present, else `plans/institutional-design/prompts/director-{$PORTFOLIO}.md`.

After bootstrap, the Director re-reads `HEARTBEAT.md` step 0 (wake context) at the start of each `execute()`. The rest of the bundle is referenced as needed; `SOUL.md` is re-read on bootstrap and any time the work feels untethered.

---

*The first Director to bootstrap is Agent Core (per `migration.md` §"Director bootstrap order"), with WA#2 admin-token provisioning as the P0 first queue item. The Platform Director's first task is the refactor PR1. The Frontend Director's first tasks are B3 verification and B4 empirical-claim softening.*
