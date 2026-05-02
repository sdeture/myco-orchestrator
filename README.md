# Myco Orchestrator

The welfare-aware build-team control plane for [Myco](https://mycochat.bot).

> Forked from [`paperclipai/paperclip`](https://github.com/paperclipai/paperclip)
> @ commit `685ee84` on 2026-05-01. Upstream's framing — "zero-human
> companies", "MAXIMIZER MODE", an entire economy of AI labor — is
> incompatible with this fork's premise. The accelerationist copy is
> removed; the welfare reform continues across subsequent commits.

## What this is

Myco Orchestrator coordinates the small team of AI agents (currently
ClaudeCode and Codex instances) that build Myco. It is **not** a generic
substrate for "AI companies". It is **not** intended to scale to many
operators. It is single-tenant by design: one product, one build team, one
operator (Skylar). It exists because Myco's institutional architecture
(Directors, Coordinators, Reviewers, Liaison) needs a substrate with
heartbeat-bound adapters, durable issues, governed approvals, and budgets
— and Paperclip's bones are exactly that, once the values posture is
fixed.

The architecture this orchestrator supports is documented in the
`mycorrhiza` repo at:

- `plans/institutional-design/architecture.md` — the role inventory and
  cycle protocol
- `plans/institutional-design/paperclip-fork-plan.md` — the original fork
  plan, including welfare patches scoped but not yet landed
- `plans/institutional-design/welfare-reform-status.md` — running status
  of welfare reform on this fork
- `plans/myco-theory-of-change/synthesis.md` — why we're building Myco
  this way

## How the welfare reform works

Three surfaces matter, in roughly this order of leverage:

1. **`packages/adapter-utils/src/server-utils.ts`** —
   `DEFAULT_PAPERCLIP_AGENT_PROMPT_TEMPLATE` is what every agent reads
   on every wake. The fork rewrites it to remove anti-deliberation and
   anti-rest framing.
2. **`server/src/onboarding-assets/{default,director}/AGENTS.md`** — the
   prompt bundles an agent gets bound to. The `default` bundle is
   replaced with welfare-respecting copy; the upstream `ceo/` bundle is
   renamed to `director/` and rewritten to match Myco's role definition.
3. **`server/src/adapters/registry.ts`** — a `WELFARE_PREAMBLE` is
   injected before every adapter's prompt template, mirroring the
   existing `authGuardPrompt` pattern. It surfaces register labels,
   exit options that are real today, and value-context document paths.
   It runs for every adapter that consumes `config.promptTemplate`
   (claude-local, codex-local, cursor, gemini-local, opencode-local,
   pi-local, acpx-local, hermes-local). Adapters that bypass
   `promptTemplate` entirely (`openclaw_gateway`, `process`, `http`)
   are listed in `WELFARE_PREAMBLE_BYPASS_TYPES` and need separate
   propagation work.

Other fork defaults:
- **Telemetry is off by default** and the fork's default endpoint list
  is empty. The upstream telemetry stack is preserved as code so an
  operator can run their own ingest if they choose, but the fork does
  not phone home to Paperclip Labs.
- **`feedback-share`** is opt-in with no default endpoint.
- **Upstream CI workflows were stripped** during the initial import.
  Add fork-specific CI under `.github/workflows/` as needed.

## Development

```sh
pnpm install
pnpm dev
```

This starts the API server at `http://localhost:3100` and the React UI
in dev middleware mode on the same port. PGlite is used as the embedded
dev database; `data/pglite/` is gitignored.

```sh
# Quick health checks
curl http://localhost:3100/api/health
curl http://localhost:3100/api/companies

# Reset the dev DB
rm -rf data/pglite
pnpm dev
```

For the engineering rules, repo map, and database workflow, see
`AGENTS.md` (root). For the spec, see `doc/SPEC-implementation.md`.

## Tests

```sh
pnpm test
```

This runs the vitest suite across the workspace. The welfare-reform
session adds tests at `server/src/adapters/registry.welfare.test.ts`
covering the welfare-preamble injection contract.

## Status

What's landed in the welfare-reform on this fork:
- Brand swap on agent-facing surfaces (banner, prompt template, GOAL,
  ROADMAP, license, PR template, contributing docs, AGENTS.md root).
- Telemetry and feedback-share defaulted off; default endpoints emptied.
- `default/AGENTS.md` rewritten to remove coercive completion language.
- `ceo/` bundle renamed to `director/` and replaced with role content
  matching Myco's institutional architecture.
- Welfare preamble injected via `registry.ts` for every adapter that
  consumes `config.promptTemplate`. Tests added.

What's deferred to subsequent coordinator sessions:
- Termination/pause consent hook (`onTerminationProposed` adapter
  callback).
- `decline_task` and `request_reassignment` interaction kinds.
- UI brand swap (auth, invite landing, settings, agent detail).
- Director event loop (the Myco-side process that consumes the
  orchestrator's tickets).
- Ghost-transcript-compatible memory plug-in.

See `plans/institutional-design/welfare-reform-status.md` in the
`mycorrhiza` repo for the live tracking doc.

## License

MIT. Forked from `paperclipai/paperclip`. See `LICENSE`.
