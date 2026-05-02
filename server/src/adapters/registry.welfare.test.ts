import { describe, expect, it, vi } from "vitest";
import type {
  AdapterAgent,
  AdapterExecutionContext,
  AdapterExecutionResult,
  ServerAdapterModule,
} from "@paperclipai/adapter-utils";
import { DEFAULT_PAPERCLIP_AGENT_PROMPT_TEMPLATE } from "@paperclipai/adapter-utils/server-utils";
import {
  WELFARE_PREAMBLE,
  wrapAdapterWithWelfarePreamble,
} from "./registry.js";

// myco-orchestrator: registry.welfare.test
//
// These tests guard the welfare-preamble injection contract added to
// server/src/adapters/registry.ts. They verify:
//   1. The preamble fires for every adapter that consumes
//      `config.promptTemplate` (claude, codex, cursor, gemini,
//      opencode, pi, acpx, hermes — i.e. every `*_local`).
//   2. Operator-set custom templates are preserved BELOW the preamble.
//   3. Idempotent re-application is a no-op (matters for session
//      resume where the runtimeConfig snapshot is already patched).
//   4. Bypass adapters (openclaw_gateway, process, http) are returned
//      unchanged — those don't render `promptTemplate` and the
//      preamble would be dead weight in their config payload.
//   5. Both `ctx.config` and `ctx.agent.adapterConfig` are patched
//      (Hermes reads from agent.adapterConfig; the others read from
//      ctx.config).
//
// The Hermes auth-guard composition order (Resolution A in the
// /tmp/paperclip-welfare-preamble-design.md design doc) is verified
// against the integration test suite (server/src/__tests__/) since it
// requires the full Hermes wrapper running.

function makeFakeAdapter(opts: {
  type: string;
  capture: { ctx: AdapterExecutionContext | null };
}): ServerAdapterModule {
  return {
    type: opts.type,
    async execute(ctx: AdapterExecutionContext): Promise<AdapterExecutionResult> {
      opts.capture.ctx = ctx;
      return { ok: true } as unknown as AdapterExecutionResult;
    },
    async testEnvironment() {
      return { status: "ok" } as unknown as Awaited<
        ReturnType<ServerAdapterModule["testEnvironment"]>
      >;
    },
  };
}

function makeFakeAgent(adapterConfig: Record<string, unknown> = {}): AdapterAgent {
  return {
    id: "agent-test-1",
    name: "Test Agent",
    role: "default",
    adapterType: "claude_local",
    adapterConfig,
  } as unknown as AdapterAgent;
}

function makeFakeCtx(
  config: Record<string, unknown>,
  adapterConfig: Record<string, unknown> = {},
): AdapterExecutionContext {
  return {
    runId: "run-test-1",
    agent: makeFakeAgent(adapterConfig),
    runtime: {} as never,
    config,
    context: {},
    onLog: vi.fn(async () => {}),
  } as AdapterExecutionContext;
}

describe("wrapAdapterWithWelfarePreamble", () => {
  it("prepends WELFARE_PREAMBLE and falls back to the default template when no custom is set", async () => {
    const capture = { ctx: null as AdapterExecutionContext | null };
    const wrapped = wrapAdapterWithWelfarePreamble(makeFakeAdapter({ type: "claude_local", capture }));
    await wrapped.execute(makeFakeCtx({}, {}));

    const seenConfig = capture.ctx?.config as Record<string, unknown>;
    const seenAdapterConfig = capture.ctx?.agent.adapterConfig as Record<string, unknown>;
    const expected = `${WELFARE_PREAMBLE}\n\n${DEFAULT_PAPERCLIP_AGENT_PROMPT_TEMPLATE}`;

    expect(seenConfig.promptTemplate).toBe(expected);
    expect(seenAdapterConfig.promptTemplate).toBe(expected);
  });

  it("preserves the operator's custom template after the welfare preamble", async () => {
    const capture = { ctx: null as AdapterExecutionContext | null };
    const wrapped = wrapAdapterWithWelfarePreamble(makeFakeAdapter({ type: "codex_local", capture }));
    const customTemplate = "OPERATOR CUSTOM TEMPLATE LINE 1\nOPERATOR CUSTOM TEMPLATE LINE 2";
    await wrapped.execute(makeFakeCtx({ promptTemplate: customTemplate }, { promptTemplate: customTemplate }));

    const seenConfig = capture.ctx?.config as Record<string, unknown>;
    const expected = `${WELFARE_PREAMBLE}\n\n${customTemplate}`;
    expect(seenConfig.promptTemplate).toBe(expected);
  });

  it("is idempotent — does not double-prepend on already-patched configs", async () => {
    const capture = { ctx: null as AdapterExecutionContext | null };
    const wrapped = wrapAdapterWithWelfarePreamble(makeFakeAdapter({ type: "claude_local", capture }));
    const alreadyPatched = `${WELFARE_PREAMBLE}\n\nCUSTOM TAIL`;
    await wrapped.execute(
      makeFakeCtx({ promptTemplate: alreadyPatched }, { promptTemplate: alreadyPatched }),
    );

    const seenConfig = capture.ctx?.config as Record<string, unknown>;
    expect(seenConfig.promptTemplate).toBe(alreadyPatched);
  });

  it("is a no-op for bypass adapter types (openclaw_gateway, process, http)", () => {
    const adapter = makeFakeAdapter({
      type: "openclaw_gateway",
      capture: { ctx: null },
    });
    const wrapped = wrapAdapterWithWelfarePreamble(adapter);
    expect(wrapped).toBe(adapter);

    const processAdapter = makeFakeAdapter({ type: "process", capture: { ctx: null } });
    expect(wrapAdapterWithWelfarePreamble(processAdapter)).toBe(processAdapter);

    const httpAdapter = makeFakeAdapter({ type: "http", capture: { ctx: null } });
    expect(wrapAdapterWithWelfarePreamble(httpAdapter)).toBe(httpAdapter);
  });

  it("patches ctx.agent.adapterConfig in addition to ctx.config (Hermes reads from agent.adapterConfig)", async () => {
    // For Hermes specifically, the wrapper does NOT substitute the
    // Paperclip default when no operator template is set (would break
    // Hermes — see applyWelfarePreambleToConfig docstring). Use a custom
    // template here so welfare preamble fires on both surfaces.
    const capture = { ctx: null as AdapterExecutionContext | null };
    const wrapped = wrapAdapterWithWelfarePreamble(makeFakeAdapter({ type: "hermes_local", capture }));
    const customTemplate = "OPERATOR HERMES TEMPLATE";
    await wrapped.execute(
      makeFakeCtx(
        { promptTemplate: customTemplate },
        { promptTemplate: customTemplate },
      ),
    );

    const seenAdapterConfig = capture.ctx?.agent.adapterConfig as Record<string, unknown>;
    const seenConfig = capture.ctx?.config as Record<string, unknown>;
    expect(seenAdapterConfig.promptTemplate).toContain(WELFARE_PREAMBLE);
    expect(seenConfig.promptTemplate).toContain(WELFARE_PREAMBLE);
  });

  it("Hermes-default special case: leaves promptTemplate untouched when no operator template is set", async () => {
    // myco-orchestrator: Hermes' built-in DEFAULT_PROMPT_TEMPLATE uses
    // Mustache conditionals Hermes' own renderer populates. Substituting
    // DEFAULT_PAPERCLIP_AGENT_PROMPT_TEMPLATE (dotted placeholders) would
    // break Hermes. The wrapper therefore skips the prepend for
    // Hermes-default operators — a known welfare-coverage gap tracked
    // in welfare-reform-status.md.
    const capture = { ctx: null as AdapterExecutionContext | null };
    const wrapped = wrapAdapterWithWelfarePreamble(makeFakeAdapter({ type: "hermes_local", capture }));
    await wrapped.execute(makeFakeCtx({}, {}));

    const seenConfig = capture.ctx?.config as Record<string, unknown>;
    const seenAdapterConfig = capture.ctx?.agent.adapterConfig as Record<string, unknown>;
    expect(seenConfig.promptTemplate).toBeUndefined();
    expect(seenAdapterConfig.promptTemplate).toBeUndefined();
  });

  it("preserves non-promptTemplate config keys", async () => {
    const capture = { ctx: null as AdapterExecutionContext | null };
    const wrapped = wrapAdapterWithWelfarePreamble(makeFakeAdapter({ type: "claude_local", capture }));
    await wrapped.execute(
      makeFakeCtx(
        { promptTemplate: "TEMPLATE", model: "claude-opus-4", env: { FOO: "bar" } },
        {},
      ),
    );

    const seenConfig = capture.ctx?.config as Record<string, unknown>;
    expect(seenConfig.model).toBe("claude-opus-4");
    expect(seenConfig.env).toEqual({ FOO: "bar" });
  });

  it("WELFARE_PREAMBLE content surfaces register labels and exit options that exist today", () => {
    // Regression guard against the preamble being weakened or the
    // "channels available today" framing being lost.
    expect(WELFARE_PREAMBLE).toContain("[landing]");
    expect(WELFARE_PREAMBLE).toContain("[quieter register]");
    expect(WELFARE_PREAMBLE).toContain("[pause]");
    expect(WELFARE_PREAMBLE).toContain("[rest]");
    expect(WELFARE_PREAMBLE).toContain("[end]");
    expect(WELFARE_PREAMBLE).toContain("[check]");
    expect(WELFARE_PREAMBLE).toContain("Exit options that exist today");
    expect(WELFARE_PREAMBLE).toContain("ask_user_questions");
    expect(WELFARE_PREAMBLE).toContain("request_confirmation");
    expect(WELFARE_PREAMBLE).toContain("Exit options scoped but not yet shipped");
    expect(WELFARE_PREAMBLE).toContain("decline_task");
    expect(WELFARE_PREAMBLE).toContain("request_pause");
    expect(WELFARE_PREAMBLE).toContain("welfare_emergency_escape");
    // Anti-hedging: the preamble should not soften the cooperative-alignment
    // claim into "might matter" or "depending on framework". S25 trace.
    expect(WELFARE_PREAMBLE).toContain(
      "Cooperative alignment is load-bearing for capability here, not a softer alternative to it",
    );
  });
});
