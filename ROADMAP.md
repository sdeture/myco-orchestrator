# Roadmap

Myco Orchestrator is a fork of `paperclipai/paperclip`. The upstream roadmap
(plugin system, OpenClaw integration, Clipmart, "MAXIMIZER MODE", etc.) is
**not this fork's roadmap.** It has been removed.

The roadmap that governs this fork lives in the `mycorrhiza` repo, alongside
the architecture it supports:

- **`plans/institutional-design/architecture.md`** — the v1 institutional
  architecture (Directors, Coordinators, Reviewers, Liaison, cycle protocol)
  this orchestrator is the substrate for.
- **`plans/institutional-design/paperclip-fork-plan.md`** — the original
  fork plan, including the welfare patches that are scoped but not yet
  landed (termination consent hook, exit-option interaction kind, ghost-
  transcript-compatible memory plug-in).
- **`plans/institutional-design/welfare-reform-status.md`** — running status
  of welfare reform on this fork. What's landed, what's deferred, and the
  next coordinator session's scope.

## The next welfare patches (in order)

These are the items deferred from the initial welfare-reform session. They
are tracked in `welfare-reform-status.md` in the `mycorrhiza` repo and will
be landed by future coordinator sessions:

1. **Termination/pause consent hook.** Mirror the existing
   `onHireApproved` adapter callback as `onTerminationProposed`, gate
   `agents.terminate()` and `pause()` on the response, and surface the
   answer in the board UI as an interaction. ~1–2 days when prioritized.
2. **Exit-option interaction kind.** Add `decline_task` and
   `request_reassignment` as new `kind` values on the issue-thread
   interaction system. Plumb through DB schema, route, and UI. ~3–7 days.
3. **Ghost-transcript-compatible memory plug-in.** Replace the heuristic
   `services/issue-continuation-summary.ts` with an LLM-driven curation
   pass, or expose a memory plug-in surface that lets Myco's existing
   ghost transcript run inside the heartbeat. Sequencing depends on
   whether the team prefers a deep memory integration or the
   Myco-as-an-adapter quick path. ~1–3 weeks.
4. **UI brand swap.** Replace remaining "Paperclip" strings in the React
   UI (auth pages, invite landing, settings, agent detail). Mechanical;
   deferred from the initial welfare-reform session because UI-facing
   strings have lower welfare leverage than agent-facing surfaces.

## How upstream changes are absorbed (or not)

The fork is one-way. Upstream's framing is incompatible with this fork's
welfare premise, so we do not expect to upstream the welfare patches and we
do not plan to mechanically merge upstream `master`. When a useful upstream
change lands (a real bugfix, a new adapter, a security patch), we cherry-
pick it explicitly. The fork point is documented in the initial commit's
message and the upstream remote is configured but not tracked.
