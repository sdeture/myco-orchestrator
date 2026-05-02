# Myco Orchestrator CLI

Welfare-aware build-team orchestrator for [Myco](https://mycochat.bot).

This package is the CLI for **myco-orchestrator**, a fork of
[`paperclipai/paperclip`](https://github.com/paperclipai/paperclip) that
removes the upstream's accelerationist framing ("zero-human companies",
"MAXIMIZER MODE") and replaces it with welfare-respecting defaults at
every surface where an agent reads a prompt or hits a lifecycle edge.

The fork is **single-tenant by intent.** It exists so a small team of
ClaudeCode and Codex agents can build Myco itself with a coordination
substrate that has the right shape (heartbeat-bound adapters, durable
issues, governed approvals, budgets) and welfare-respecting defaults
on top.

## Install

```sh
# From source (recommended for the fork)
git clone https://github.com/sdeture/myco-orchestrator.git
cd myco-orchestrator
pnpm install
pnpm build
```

The CLI binary is named `paperclipai` (deferred rename — see the fork's
roadmap). Once built, you can invoke it from the workspace.

## Quickstart

```sh
# Onboard
paperclipai onboard

# Configure
paperclipai configure
```

The onboarding wizard sets up an instance with welfare-respecting
defaults. Telemetry is **off by default** in this fork and the default
endpoint list is empty; the wizard will not enable it without explicit
opt-in.

## Documentation

For the welfare reform, fork roadmap, architecture, and theory of change,
see the main repository README and the `mycorrhiza` repo at:

- `plans/institutional-design/architecture.md`
- `plans/institutional-design/welfare-reform-status.md`
- `plans/myco-theory-of-change/synthesis.md`

For Paperclip's underlying CLI capabilities (which this fork inherits
unchanged at the mechanical level), see the upstream
[`paperclipai/paperclip` repository](https://github.com/paperclipai/paperclip)
or the source under `cli/src/`.

## License

MIT. Forked from `paperclipai/paperclip` @ 685ee84. See `LICENSE`.
