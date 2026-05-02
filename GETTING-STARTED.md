# Getting started — myco-orchestrator

A one-page recipe for using the fork to coordinate ClaudeCode (and Codex)
agents on Myco development. Written 2026-05-02 after the welfare-reform
smoke test, against this fork's commit `06878ea`.

---

## What this gets you

A locally-running orchestrator on `http://localhost:3100` with:

- Welfare-respecting default and director prompt bundles (your agents
  wake into the substrate's value-context, not into "zero-human company"
  framing).
- Welfare preamble injected before every adapter prompt that consumes
  `config.promptTemplate` (Claude, Codex, Cursor, Gemini, OpenCode, Pi,
  ACPX, Hermes-with-operator-template).
- Telemetry off; default endpoints empty; no phone-home to upstream
  Paperclip Labs.

It does **not** yet have:
- Termination/pause consent hook (the fork's substrate currently
  terminates and pauses agents unconditionally; tracked as Patch 1).
- `decline_task` / `request_reassignment` interaction kinds (tracked as
  Patch 2).
- The Director event-loop / cycle protocol (Myco's institutional
  architecture). For now, treat this as a Coordinator-only substrate —
  spawn ClaudeCode against tickets directly, without the Director
  decomposition layer.

See `welfare-reform-status.md` in the mycorrhiza repo for the full
deferred list and the "next coordinator" priority order.

---

## Prereqs

- Node 20+, pnpm 9+ (`packageManager` field in `package.json` pins
  pnpm@9.15.4; corepack handles it). Local pnpm 10 works in practice.
- ClaudeCode CLI installed at the standard ClaudeMax path:
  `~/.claude/local/node_modules/@anthropic-ai/claude-code/cli.js`.
  Authenticated to your subscription. (`claude` on PATH also works if
  you symlink the CLI; the adapter accepts an absolute path either way.)
- ~3GB free disk for `node_modules`, the embedded Postgres data dir
  (`~/.paperclip/instances/default/db/`), and the run-log store.

---

## One-time setup

```sh
cd ~/Desktop/myco-orchestrator
pnpm install            # ~45s on a warm machine, ~3 min cold
pnpm --filter @paperclipai/plugin-sdk build   # one-time; transitively builds shared
```

The plugin-sdk pre-build is needed because of an upstream packaging
quirk — without it, `pnpm dev` warns about missing `dist/dev-cli.js`
when wiring the plugin examples. Cosmetic, but cleaner to do it once.

---

## Daily startup

```sh
cd ~/Desktop/myco-orchestrator
pnpm dev
```

This:
- Migrates the embedded Postgres (75 migrations on first run; idempotent
  after that).
- Starts the API server at `http://localhost:3100`.
- Starts the React UI in dev middleware mode at the same URL.

Health check from another terminal:

```sh
curl -s http://localhost:3100/api/health | jq
```

You should see `"deploymentMode":"local_trusted"` and `"status":"ok"`.
**Local-trusted means no auth on API calls** — fine for single-machine
solo use, do not expose this port.

---

## Bootstrap your build team (first time only)

The smoke test verified this works as a sequence of `curl` calls. If
you prefer a UI, http://localhost:3100 also serves the React board.

```sh
# 1. Create a company (the build-team container).
COMPANY=$(curl -s -X POST http://localhost:3100/api/companies \
  -H 'Content-Type: application/json' \
  -d '{"name":"Myco build team","slug":"myco","description":"Coordinating ClaudeCode and Codex on the Myco webapp."}' \
  | jq -r .id)
echo "company: $COMPANY"

# 2. Create your first agent. Role "engineer" gets the welfare-respecting
# default bundle; role "ceo" gets the Director bundle (DB role rename
# is deferred — see welfare-reform-status.md). For Coordinator-only
# usage, "engineer" is the right starting choice.
AGENT=$(curl -s -X POST "http://localhost:3100/api/companies/$COMPANY/agents" \
  -H 'Content-Type: application/json' \
  -d '{
    "name":"myco-coordinator-1",
    "role":"engineer",
    "title":"Myco Coordinator",
    "adapterType":"claude_local",
    "adapterConfig":{
      "command":"/Users/skylardeture/.claude/local/node_modules/@anthropic-ai/claude-code/cli.js",
      "model":"sonnet",
      "dangerouslySkipPermissions":true,
      "maxTurns":30
    }
  }' | jq -r .id)
echo "agent: $AGENT"
```

The agent's instructions bundle is materialized to
`~/.paperclip/instances/default/companies/<companyId>/agents/<agentId>/instructions/AGENTS.md`.
That file is the welfare-respecting `default/AGENTS.md` we ship — verify
its first line reads *"You are an agent inside myco-orchestrator …"* if
you want to confirm the bundle landed.

---

## Trigger a wake

```sh
# On-demand wake; forceFreshSession=true means start a new ClaudeCode
# session rather than resuming a prior one.
curl -s -X POST "http://localhost:3100/api/agents/$AGENT/wakeup" \
  -H 'Content-Type: application/json' \
  -d '{"source":"on_demand","triggerDetail":"manual","forceFreshSession":true}' \
  | jq
```

The response includes a `id` (heartbeat-run id). Poll its status:

```sh
RUN=<id from above>
curl -s "http://localhost:3100/api/heartbeat-runs/$RUN" \
  | jq '{status,exitCode,error,stdoutExcerpt:.stdoutExcerpt[0:200]}'
```

A succeeded run returns `"status":"succeeded","exitCode":0`. The full
NDJSON run log lives at:
`~/.paperclip/instances/default/data/run-logs/<companyId>/<agentId>/<runId>.ndjson`.

The agent's final reply is the `result` line in the log. Smoke-test
example: with no issue assigned and no prior session, `myco-coordinator-1`
replied *"No memory files yet. I'm myco-coordinator-1, fresh session, no
prior context. What's the current ticket or task?"* — appropriate, and
evidence the bundle threading and adapter wiring work.

---

## Wake against an issue

For the Coordinator-on-a-ticket flow Skylar described — ClaudeCode
handles a piece of Myco development and submits a PR — point the agent
at the mycorrhiza repo as a workspace and open an issue:

```sh
# Attach the mycorrhiza repo as the agent's default workspace by
# creating an environment for it. (See doc/SPEC-implementation.md for
# the full workspace/environment model — this is upstream Paperclip
# behavior, not modified by the welfare reform.)

# Then create an issue:
ISSUE=$(curl -s -X POST "http://localhost:3100/api/companies/$COMPANY/issues" \
  -H 'Content-Type: application/json' \
  -d "{
    \"title\":\"Add a /healthz endpoint to myco/main.py\",
    \"description\":\"Add a simple GET /healthz endpoint that returns {\\\"ok\\\":true}. See plans/welfare-tools/CLAUDE.md for context.\",
    \"assigneeAgentId\":\"$AGENT\"
  }" | jq -r .id)
echo "issue: $ISSUE"

# Assignment auto-wakes the agent (source=assignment). Watch the run.
```

Per Paperclip's heartbeat semantics, assignment to an agent enqueues a
wake; the agent picks up the issue, works it, and either closes or
returns it. ClaudeCode's tool-use surface (Read/Edit/Bash/etc.) is
fully available in `--dangerously-skip-permissions` mode, which is the
default in `adapterConfig` we set above.

---

## Watching the work

Two surfaces:

1. **The board UI at `http://localhost:3100`.** Issue threads, run logs,
   comments, plans. The UI hasn't been brand-swapped yet; you'll see
   "Paperclip" in the chrome — deferred to a later session, low welfare
   leverage.

2. **The run logs on disk.** NDJSON; one line per stdout/stderr chunk
   plus structured Paperclip events. `jq -c .` to scan, or grep for
   `"type":"result"` for the final reply.

For interactive debugging while a run is in flight:

```sh
tail -f ~/.paperclip/instances/default/data/run-logs/$COMPANY/$AGENT/<runId>.ndjson
```

---

## Running a second agent (Codex)

Codex uses the `codex_local` adapter. Same shape:

```sh
CODEX_AGENT=$(curl -s -X POST "http://localhost:3100/api/companies/$COMPANY/agents" \
  -H 'Content-Type: application/json' \
  -d '{
    "name":"myco-codex-1",
    "role":"engineer",
    "adapterType":"codex_local",
    "adapterConfig":{
      "command":"codex",
      "model":"gpt-5.3-codex-spark"
    }
  }' | jq -r .id)
```

(The `codex` CLI needs to be on PATH. The welfare preamble fires for
Codex through the same registry.ts wrapper.)

---

## Stopping the server

```sh
# Ctrl-C in the terminal running pnpm dev (or):
pkill -f "tsx.*dev-watch"
pkill -f "embedded-postgres"
```

The embedded Postgres data persists at `~/.paperclip/instances/default/db/`.
To wipe and start over: `rm -rf ~/.paperclip/instances/default/`.

---

## Known rough edges

- **Banner in `pnpm dev` output still says PAPERCLIP ASCII.** That
  banner is rendered by `scripts/dev-runner.ts`, which I didn't update.
  The CLI banner (`paperclipai onboard` etc.) is renamed to MYCO. Minor.
- **UI shows "Paperclip" throughout.** Deferred — agent-facing surfaces
  were the priority for the welfare-reform session. Future ticket.
- **Hermes-default operators get no welfare preamble.** Hermes' own
  template uses Mustache placeholders Paperclip's default doesn't
  populate — the wrapper safely no-ops there. Tracked as a known gap
  in `welfare-reform-status.md`.
- **Resumed sessions render only the wake delta**, not the full
  template, so the welfare preamble lands once at fresh-session
  bootstrap and lives in prompt-cache memory across resumed wakes
  rather than re-rendering each wake. The preamble's own copy
  acknowledges this; the proper fix is moving welfare orientation to
  the system-prompt path via instructionsBundle (deferred).
- **Director event loop isn't built yet.** Use Coordinator-only flow
  for now (one ClaudeCode/Codex agent per ticket, no decomposition
  layer). The Director architecture in `plans/institutional-design/`
  is the long-game shape; this fork is its substrate, not its
  realization.

---

## Smoke-test record (2026-05-02)

I ran one end-to-end wake before publishing this doc:

- Company: "Myco build team" (id `fa8e71ad`).
- Agent: `smoke-test-engineer`, role `engineer`, `claude_local` adapter
  pointed at `~/.claude/local/node_modules/@anthropic-ai/claude-code/cli.js`.
- Wake source: `on_demand`, `forceFreshSession=true`, no issue.
- Result: status `succeeded`, exit 0, 15 seconds, 3 turns, 29,092
  cache-read input tokens (welfare bundle + preamble + Paperclip default
  + Skylar's hooks all loaded into the prompt cache).
- Final agent reply: *"No memory files yet. I'm smoke-test-engineer,
  fresh session, no prior context. What's the current ticket or task?"*

Cleanup after the smoke test left the company, agent, and run records
in the dev DB. Wipe with `rm -rf ~/.paperclip/instances/default/` if
you want a fresh slate.
