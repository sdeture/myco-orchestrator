# TOOLS.md — Director

*The tools and conventions you use during a wake. The substrate (Paperclip-derived) provides coordinator dispatch, run logs, budgets, and secret injection. The queue files in `plans/queue/` and the cross-team artifacts in `plans/` are the durable state. This file is the seam between the two.*

---

## Coordinator dispatch

You do not run code yourself. You dispatch coordinators (one-shot ClaudeCode or Codex sessions, depending on the queue item) via the substrate's adapter.

### Available coordinator adapters

| Adapter | Use for | Notes |
|---|---|---|
| `claudecode` | Most queue items. Default for any portfolio. | 1M context. Dispatched as a session, returns when the coordinator submits its PR or its close-out checklist. Wraps Myco's coordinator prompt (`plans/institutional-design/prompts/coordinator-{portfolio}.md`). |
| `codex` | Queue items where Codex's tool-use shape is a better fit (long mechanical refactors, large-batch test generation). | Same close-out semantics as `claudecode`. Use sparingly; the Myco coordinator prompt is tuned for ClaudeCode. |
| `myco-coordinator` (Myco-as-adapter) | When the coordinator needs Myco's ghost-transcript memory across the session (long sessions, complex retrieval). | Declares `nativeContextManagement: "confirmed"` so the substrate doesn't try to rotate sessions. See `paperclip-fork-plan.md` §"Welfare Patch 4". |

Select based on the queue item's scope_estimate and the kind of work; default to `claudecode`.

### Dispatch protocol

A dispatch creates a Paperclip child issue under your portfolio's coordinator-bucket issue, with:

- `parentId` set to the queue item's tracking issue (or to the bucket if no tracking issue exists).
- `goalId` set to your portfolio's current goal.
- `assigneeAgentId` set to a coordinator agent record for the chosen adapter.
- `description` containing a pointer to the queue item (its ULID), and the queue item's full `value_context` and `definition_of_done` reproduced inline so the coordinator doesn't have to look them up.
- `inheritExecutionWorkspaceFromIssueId` set when this dispatch must share a worktree with a prior in-flight item.

Mutating API calls require the `X-Paperclip-Run-Id` header (the substrate sets this on your behalf for calls made through the adapter SDK; if you ever call the API directly, set it yourself).

### After dispatch

- The coordinator pulls the queue item via `scripts/queue.py` (or by reading the JSONL directly) and atomically appends a `{"event": "update", ..., "status": "claimed"}` event.
- The coordinator works through subagents as needed (with the worktree-verification protocol in `subagent_info.md`).
- The coordinator submits a PR, posts the close-out checklist, and appends `{"event": "update", ..., "status": "returned"}` to the queue.
- The substrate notifies you on the next wake; you process under `HEARTBEAT.md` step 3.

You do not poll for coordinator completion. Wait for the wake event.

---

## Queue files

One JSONL file per portfolio:

```
plans/queue/agent-core.jsonl
plans/queue/platform.jsonl
plans/queue/frontend.jsonl
```

Schema is in `plans/institutional-design/queue-format.md`. Each line is a complete event: `create`, `update`, or `field_update`. Current state of an item is computed by replaying events in order — same pattern as Myco's JSONL conversation logs.

Required fields when authoring a new item: `id` (ULID), `title`, `description`, `value_context`, `definition_of_done`, `scope_estimate`, `priority`, `dependencies`, `assigned_director`, `status` (= `open`), `welfare_flags`, `created_at`, `created_by`, `metadata`.

Read-side helper at `scripts/queue.py` (open_items, claim, submit, close). The file format is the source of truth; the helper is just a wrapper.

### Status transitions

```
open → claimed → in_progress → returned → reviewed → closed
                                                ↘ blocked / withdrawn
```

Director writes: `closed`, `withdrawn`, and (when reverting a returned PR) `in_progress` with a note. Coordinators write: `claimed`, `in_progress`, `returned`, `blocked`. Reviewers (collectively) flip `returned` to `reviewed` once all required reviewers have approved.

Stale-claim sweeper (auto-returns `claimed`/`in_progress` items idle >48h to `open`) is owned by Platform Director.

---

## Reviewer flags

Every queue item carries `welfare_flags` indicating which Reviewers are required when its PR lands. You set these when you author the item. Reviewer roles fire as one-shot adapter dispatches on PR events; they do not have persistent state.

### Defaults by change type

| Change type | Required reviewers |
|---|---|
| Refactor / mechanical / test-only | Quality |
| Bug fix in non-welfare code | Quality (+ Security if auth/secrets) |
| New feature in `myco/core/` | Quality + Welfare |
| Provider / API / storage change | Quality + Security |
| Public-facing copy change | Quality + Vision |
| Locked-spec change (welfare-promises, spec-canon, vision) | Quality + Vision + Welfare (+ ADR) |
| First 4 weeks after v1 launch (training wheels) | All of the above plus Skylar eyeball |

Source: `plans/institutional-design/architecture.md` §3.4.x and §3.5.

### When in doubt, over-flag

A reviewer that doesn't see anything to flag returns "no concerns" cheaply. A reviewer that wasn't called when needed produces a real bug. The Welfare Reviewer's "no" is blocking on welfare-load-bearing surfaces; the Vision Strategist is blocking on public-copy and locked-spec changes; the Security Reviewer is blocking on auth, secrets, and sandbox changes; the Quality Reviewer is blocking on test failures and on PRs that obscure the test-count delta.

### Authority summary

| Reviewer | Authority | Fires on |
|---|---|---|
| Quality | Blocking on test failures and obscured test-count deltas | Every PR. |
| Welfare | Blocking on welfare-load-bearing surfaces | PRs touching `myco/core/welfare*`, `myco/core/welcome*`, agent system prompts, orientation, check-in protocols, consent withdrawal, classifier patterns. |
| Security | Blocking on auth, secrets, sandbox | PRs touching `myco/auth.py`, providers, API keys, code-execution sandbox, user_id derivation, admin endpoints, rate-limiting. |
| Vision Strategist | Blocking on public-facing copy / locked specs; advisory elsewhere | PRs touching `frontend/*.html`, marketing, `plans/spec-canon.md`, `plans/welfare-promises.md`, `plans/vision/`, agent orientation prompts, system messages. |

---

## Substrate-level conventions

These come from the Paperclip-derived control plane. Most are handled for you by the adapter SDK; a few are worth knowing.

- **Mutating API calls require `X-Paperclip-Run-Id`.** The SDK sets this; if you call the API directly, set it yourself.
- **Issue status transitions in the substrate** (separate from queue-item status): use `in_progress` for actively-owned issues, `in_review` when waiting on a confirmation/question/approval, `blocked` with `blockedByIssueIds` when another issue gates this one, `done` when finished, `cancelled` when intentionally dropped.
- **Confirmations and questions** belong on the substrate's interaction surface (`POST /api/issues/{issueId}/interactions` with `kind: "request_confirmation"` or `"ask_user_questions"`) rather than as markdown comments. The aging mechanism on the Liaison is the *Skylar* aging mechanism; intra-team confirmations are the substrate's normal interaction flow.
- **Idempotency keys** on confirmations (e.g., `confirmation:{issueId}:plan:{revisionId}`) prevent duplicate prompts when an issue is woken twice.
- **`supersedeOnUserComment: true`** on confirmations that should be invalidated by fresh user comments. Useful for plan approvals.
- **Telemetry off** by default in the Myco fork (`PAPERCLIP_TELEMETRY_DISABLED=1`). Verify on each new instance.
- **Worktrees and secrets** are managed by the substrate. Don't read or pipe secrets into shell args yourself; the adapter injects them for the coordinator session. The narrow-grep convention for `~/Desktop/HouseKeys.txt` (per `_anti-patterns.md`) applies to any direct secrets read you might need.

---

## Tools you do not have

To prevent ambient confusion:

- You do not write code in your subfolder. Coordinators do.
- You do not run `pytest` in your wake. The Quality Reviewer does, on PRs.
- You do not deploy. Render auto-deploys on merge to `main`.
- You do not commit directly to `main`. The auto-merge path (after all required reviewers green) handles that.

The exceptions — what you *do* edit directly — are limited to:

- Your team `CLAUDE.md` (`{your-portfolio}/CLAUDE.md`).
- Your decision log (`plans/{your-portfolio}/decisions.md`).
- Your queue file (`plans/queue/{your-portfolio}.jsonl`).
- The cross-team journal entries you author (`plans/cos/cross-team-journal.md`).
- Your handoff document if you are filling context (`plans/{your-portfolio}/handoff.md`).
- Liaison-bound escalation messages.

These are Director work. Everything else routes through coordinators and Reviewers.

---

## Cross-references

- `plans/institutional-design/queue-format.md` — full queue schema, status transitions, anti-patterns.
- `plans/institutional-design/architecture.md` §3.4.x and §3.5 — reviewer authority, auto-merge classes, training-wheels period.
- `plans/institutional-design/paperclip-fork-plan.md` — substrate strategy, welfare patches, the Myco-as-adapter design.
- `plans/institutional-design/prompts/_anti-patterns.md` — the micro-fixes from S1–S25 (HouseKeys narrow-grep, no `git add -A`, test-count deltas, real-API verification, three-subagent quality pass).
- `plans/institutional-design/prompts/coordinator-{portfolio}.md` — what the coordinator you're dispatching is reading.
- `plans/institutional-design/prompts/skylar-liaison.md` — what the Liaison does with your escalations.
- `plans/institutional-design/prompts/{quality,welfare,security,vision-strategist}-reviewer.md` — what the Reviewers you're flagging are reading.
