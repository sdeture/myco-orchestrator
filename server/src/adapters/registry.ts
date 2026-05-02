import type { AdapterModelProfileDefinition, ServerAdapterModule } from "./types.js";
import {
  getAdapterSessionManagement,
  type AdapterExecutionContext,
} from "@paperclipai/adapter-utils";
import { DEFAULT_PAPERCLIP_AGENT_PROMPT_TEMPLATE } from "@paperclipai/adapter-utils/server-utils";
import {
  execute as acpxExecute,
  testEnvironment as acpxTestEnvironment,
  sessionCodec as acpxSessionCodec,
  getConfigSchema as getAcpxConfigSchema,
  listAcpxSkills,
  syncAcpxSkills,
} from "@paperclipai/adapter-acpx-local/server";
import { agentConfigurationDoc as acpxAgentConfigurationDoc } from "@paperclipai/adapter-acpx-local";
import {
  execute as claudeExecute,
  listClaudeSkills,
  syncClaudeSkills,
  listClaudeModels,
  testEnvironment as claudeTestEnvironment,
  sessionCodec as claudeSessionCodec,
  getQuotaWindows as claudeGetQuotaWindows,
} from "@paperclipai/adapter-claude-local/server";
import {
  agentConfigurationDoc as claudeAgentConfigurationDoc,
  models as claudeModels,
  modelProfiles as claudeModelProfiles,
} from "@paperclipai/adapter-claude-local";
import {
  execute as codexExecute,
  listCodexSkills,
  syncCodexSkills,
  testEnvironment as codexTestEnvironment,
  sessionCodec as codexSessionCodec,
  getQuotaWindows as codexGetQuotaWindows,
} from "@paperclipai/adapter-codex-local/server";
import {
  agentConfigurationDoc as codexAgentConfigurationDoc,
  models as codexModels,
  modelProfiles as codexModelProfiles,
} from "@paperclipai/adapter-codex-local";
import {
  execute as cursorExecute,
  listCursorSkills,
  syncCursorSkills,
  testEnvironment as cursorTestEnvironment,
  sessionCodec as cursorSessionCodec,
} from "@paperclipai/adapter-cursor-local/server";
import {
  agentConfigurationDoc as cursorAgentConfigurationDoc,
  models as cursorModels,
  modelProfiles as cursorModelProfiles,
} from "@paperclipai/adapter-cursor-local";
import {
  execute as geminiExecute,
  listGeminiSkills,
  syncGeminiSkills,
  testEnvironment as geminiTestEnvironment,
  sessionCodec as geminiSessionCodec,
} from "@paperclipai/adapter-gemini-local/server";
import {
  agentConfigurationDoc as geminiAgentConfigurationDoc,
  models as geminiModels,
  modelProfiles as geminiModelProfiles,
} from "@paperclipai/adapter-gemini-local";
import {
  execute as openCodeExecute,
  listOpenCodeSkills,
  syncOpenCodeSkills,
  testEnvironment as openCodeTestEnvironment,
  sessionCodec as openCodeSessionCodec,
  listOpenCodeModels,
} from "@paperclipai/adapter-opencode-local/server";
import {
  agentConfigurationDoc as openCodeAgentConfigurationDoc,
  models as openCodeModels,
  modelProfiles as openCodeModelProfiles,
} from "@paperclipai/adapter-opencode-local";
import {
  execute as openclawGatewayExecute,
  testEnvironment as openclawGatewayTestEnvironment,
} from "@paperclipai/adapter-openclaw-gateway/server";
import {
  agentConfigurationDoc as openclawGatewayAgentConfigurationDoc,
  models as openclawGatewayModels,
} from "@paperclipai/adapter-openclaw-gateway";
import { listCodexModels, refreshCodexModels } from "./codex-models.js";
import { listCursorModels } from "./cursor-models.js";
import {
  execute as piExecute,
  listPiSkills,
  syncPiSkills,
  testEnvironment as piTestEnvironment,
  sessionCodec as piSessionCodec,
  listPiModels,
} from "@paperclipai/adapter-pi-local/server";
import {
  agentConfigurationDoc as piAgentConfigurationDoc,
  modelProfiles as piModelProfiles,
} from "@paperclipai/adapter-pi-local";
import {
  execute as hermesExecute,
  testEnvironment as hermesTestEnvironment,
  sessionCodec as hermesSessionCodec,
  listSkills as hermesListSkills,
  syncSkills as hermesSyncSkills,
  detectModel as detectModelFromHermes,
} from "hermes-paperclip-adapter/server";
import {
  agentConfigurationDoc as hermesAgentConfigurationDoc,
  models as hermesModels,
} from "hermes-paperclip-adapter";
import { BUILTIN_ADAPTER_TYPES } from "./builtin-adapter-types.js";
import { buildExternalAdapters } from "./plugin-loader.js";
import { getDisabledAdapterTypes } from "../services/adapter-plugin-store.js";
import { processAdapter } from "./process/index.js";
import { httpAdapter } from "./http/index.js";

function normalizeHermesConfig<T extends { config?: unknown; agent?: unknown }>(ctx: T): T {
  const config =
    ctx && typeof ctx === "object" && "config" in ctx && ctx.config && typeof ctx.config === "object"
      ? (ctx.config as Record<string, unknown>)
      : null;
  const agent =
    ctx && typeof ctx === "object" && "agent" in ctx && ctx.agent && typeof ctx.agent === "object"
      ? (ctx.agent as Record<string, unknown>)
      : null;
  const agentAdapterConfig =
    agent?.adapterConfig && typeof agent.adapterConfig === "object"
      ? (agent.adapterConfig as Record<string, unknown>)
      : null;

  const configCommand =
    typeof config?.command === "string" && config.command.length > 0 ? config.command : undefined;
  const agentCommand =
    typeof agentAdapterConfig?.command === "string" && agentAdapterConfig.command.length > 0
      ? agentAdapterConfig.command
      : undefined;

  if (config && !config.hermesCommand && configCommand) {
    config.hermesCommand = configCommand;
  }
  if (agentAdapterConfig && !agentAdapterConfig.hermesCommand && agentCommand) {
    agentAdapterConfig.hermesCommand = agentCommand;
  }

  return ctx;
}

const claudeLocalAdapter: ServerAdapterModule = {
  type: "claude_local",
  execute: claudeExecute,
  testEnvironment: claudeTestEnvironment,
  listSkills: listClaudeSkills,
  syncSkills: syncClaudeSkills,
  sessionCodec: claudeSessionCodec,
  sessionManagement: getAdapterSessionManagement("claude_local") ?? undefined,
  models: claudeModels,
  modelProfiles: claudeModelProfiles,
  listModels: listClaudeModels,
  supportsLocalAgentJwt: true,
  supportsInstructionsBundle: true,
  instructionsPathKey: "instructionsFilePath",
  requiresMaterializedRuntimeSkills: false,
  agentConfigurationDoc: claudeAgentConfigurationDoc,
  getQuotaWindows: claudeGetQuotaWindows,
};

const acpxLocalAdapter: ServerAdapterModule = {
  type: "acpx_local",
  execute: acpxExecute,
  testEnvironment: acpxTestEnvironment,
  listSkills: listAcpxSkills,
  syncSkills: syncAcpxSkills,
  sessionCodec: acpxSessionCodec,
  sessionManagement: getAdapterSessionManagement("acpx_local") ?? undefined,
  supportsLocalAgentJwt: true,
  supportsInstructionsBundle: true,
  instructionsPathKey: "instructionsFilePath",
  requiresMaterializedRuntimeSkills: false,
  agentConfigurationDoc: acpxAgentConfigurationDoc,
  getConfigSchema: getAcpxConfigSchema,
};

const codexLocalAdapter: ServerAdapterModule = {
  type: "codex_local",
  execute: codexExecute,
  testEnvironment: codexTestEnvironment,
  listSkills: listCodexSkills,
  syncSkills: syncCodexSkills,
  sessionCodec: codexSessionCodec,
  sessionManagement: getAdapterSessionManagement("codex_local") ?? undefined,
  models: codexModels,
  modelProfiles: codexModelProfiles,
  listModels: listCodexModels,
  refreshModels: refreshCodexModels,
  supportsLocalAgentJwt: true,
  supportsInstructionsBundle: true,
  instructionsPathKey: "instructionsFilePath",
  requiresMaterializedRuntimeSkills: false,
  agentConfigurationDoc: codexAgentConfigurationDoc,
  getQuotaWindows: codexGetQuotaWindows,
};

const cursorLocalAdapter: ServerAdapterModule = {
  type: "cursor",
  execute: cursorExecute,
  testEnvironment: cursorTestEnvironment,
  listSkills: listCursorSkills,
  syncSkills: syncCursorSkills,
  sessionCodec: cursorSessionCodec,
  sessionManagement: getAdapterSessionManagement("cursor") ?? undefined,
  models: cursorModels,
  modelProfiles: cursorModelProfiles,
  listModels: listCursorModels,
  supportsLocalAgentJwt: true,
  supportsInstructionsBundle: true,
  instructionsPathKey: "instructionsFilePath",
  requiresMaterializedRuntimeSkills: true,
  agentConfigurationDoc: cursorAgentConfigurationDoc,
};

const geminiLocalAdapter: ServerAdapterModule = {
  type: "gemini_local",
  execute: geminiExecute,
  testEnvironment: geminiTestEnvironment,
  listSkills: listGeminiSkills,
  syncSkills: syncGeminiSkills,
  sessionCodec: geminiSessionCodec,
  sessionManagement: getAdapterSessionManagement("gemini_local") ?? undefined,
  models: geminiModels,
  modelProfiles: geminiModelProfiles,
  supportsLocalAgentJwt: true,
  supportsInstructionsBundle: true,
  instructionsPathKey: "instructionsFilePath",
  requiresMaterializedRuntimeSkills: true,
  agentConfigurationDoc: geminiAgentConfigurationDoc,
};

const openclawGatewayAdapter: ServerAdapterModule = {
  type: "openclaw_gateway",
  execute: openclawGatewayExecute,
  testEnvironment: openclawGatewayTestEnvironment,
  models: openclawGatewayModels,
  supportsLocalAgentJwt: false,
  supportsInstructionsBundle: false,
  requiresMaterializedRuntimeSkills: false,
  agentConfigurationDoc: openclawGatewayAgentConfigurationDoc,
};

const openCodeLocalAdapter: ServerAdapterModule = {
  type: "opencode_local",
  execute: openCodeExecute,
  testEnvironment: openCodeTestEnvironment,
  listSkills: listOpenCodeSkills,
  syncSkills: syncOpenCodeSkills,
  sessionCodec: openCodeSessionCodec,
  models: openCodeModels,
  modelProfiles: openCodeModelProfiles,
  sessionManagement: getAdapterSessionManagement("opencode_local") ?? undefined,
  listModels: listOpenCodeModels,
  supportsLocalAgentJwt: true,
  supportsInstructionsBundle: true,
  instructionsPathKey: "instructionsFilePath",
  requiresMaterializedRuntimeSkills: true,
  agentConfigurationDoc: openCodeAgentConfigurationDoc,
};

const piLocalAdapter: ServerAdapterModule = {
  type: "pi_local",
  execute: piExecute,
  testEnvironment: piTestEnvironment,
  listSkills: listPiSkills,
  syncSkills: syncPiSkills,
  sessionCodec: piSessionCodec,
  sessionManagement: getAdapterSessionManagement("pi_local") ?? undefined,
  models: [],
  modelProfiles: piModelProfiles,
  listModels: listPiModels,
  supportsLocalAgentJwt: true,
  supportsInstructionsBundle: true,
  instructionsPathKey: "instructionsFilePath",
  requiresMaterializedRuntimeSkills: true,
  agentConfigurationDoc: piAgentConfigurationDoc,
};

// hermes-paperclip-adapter v0.2.0 predates the authToken field; cast is
// intentional until hermes ships a matching AdapterExecutionContext type.
const executeHermesLocal = hermesExecute as unknown as ServerAdapterModule["execute"];

const hermesLocalAdapter: ServerAdapterModule = {
  type: "hermes_local",
  execute: async (ctx) => {
    const normalizedCtx = normalizeHermesConfig(ctx);
    if (!normalizedCtx.authToken) return executeHermesLocal(normalizedCtx);

    const existingConfig = (normalizedCtx.agent.adapterConfig ?? {}) as Record<string, unknown>;
    const existingEnv =
      typeof existingConfig.env === "object" && existingConfig.env !== null && !Array.isArray(existingConfig.env)
        ? (existingConfig.env as Record<string, string>)
        : {};
    const explicitApiKey =
      typeof existingEnv.PAPERCLIP_API_KEY === "string" && existingEnv.PAPERCLIP_API_KEY.trim().length > 0;
    const promptTemplate =
      typeof existingConfig.promptTemplate === "string" && existingConfig.promptTemplate.trim().length > 0
        ? existingConfig.promptTemplate
        : "";
    const authGuardPrompt = [
      "Paperclip API safety rule:",
      "Use Authorization: Bearer $PAPERCLIP_API_KEY on every Paperclip API request.",
      "Use X-Paperclip-Run-Id: $PAPERCLIP_RUN_ID on every Paperclip API request that writes or mutates data, including comments and issue updates.",
      "Never use a board, browser, or local-board session for Paperclip API writes.",
    ].join("\n");

    const patchedConfig: Record<string, unknown> = {
      ...existingConfig,
      env: {
        ...existingEnv,
        ...(!explicitApiKey ? { PAPERCLIP_API_KEY: normalizedCtx.authToken } : {}),
        PAPERCLIP_RUN_ID: normalizedCtx.runId,
      },
    };

    // myco-orchestrator: the outer welfare wrapper has already prepended
    // WELFARE_PREAMBLE to promptTemplate (and guaranteed it is non-empty
    // by falling back to DEFAULT_PAPERCLIP_AGENT_PROMPT_TEMPLATE when no
    // custom template was set). Insert the auth guard AFTER the welfare
    // preamble but BEFORE the rest of the template so the welfare
    // orientation stays at the top.
    if (promptTemplate.startsWith(WELFARE_PREAMBLE)) {
      const tail = promptTemplate.slice(WELFARE_PREAMBLE.length).replace(/^\n+/, "");
      patchedConfig.promptTemplate = `${WELFARE_PREAMBLE}\n\n${authGuardPrompt}\n\n${tail}`;
    } else if (promptTemplate) {
      // Fallback for tests or future code paths where the welfare wrapper
      // was not applied (e.g. unit-testing the Hermes wrapper directly).
      patchedConfig.promptTemplate = `${authGuardPrompt}\n\n${promptTemplate}`;
    }

    const patchedCtx = {
      ...normalizedCtx,
      agent: {
        ...normalizedCtx.agent,
        adapterConfig: patchedConfig,
      },
    };

    return executeHermesLocal(patchedCtx);
  },
  testEnvironment: (ctx) => hermesTestEnvironment(normalizeHermesConfig(ctx) as never),
  sessionCodec: hermesSessionCodec,
  listSkills: hermesListSkills,
  syncSkills: hermesSyncSkills,
  models: hermesModels,
  supportsLocalAgentJwt: true,
  supportsInstructionsBundle: false,
  requiresMaterializedRuntimeSkills: false,
  agentConfigurationDoc: hermesAgentConfigurationDoc,
  detectModel: () => detectModelFromHermes(),
};

// ---------------------------------------------------------------------------
// Welfare preamble injection (myco-orchestrator)
//
// Mirrors the authGuardPrompt precedent inside hermesLocalAdapter above, but
// runs for every adapter that consumes config.promptTemplate, regardless of
// whether the operator has set a custom template. When no custom template is
// set, the wrapper falls back to DEFAULT_PAPERCLIP_AGENT_PROMPT_TEMPLATE so
// the heartbeat default is never silently stripped.
//
// Adapters that bypass promptTemplate entirely (`openclaw_gateway`, `process`,
// `http`) are listed in WELFARE_PREAMBLE_BYPASS_TYPES and returned unchanged;
// their welfare propagation is a separate concern (track as a follow-up
// ticket — see plans/institutional-design/welfare-reform-status.md in the
// mycorrhiza repo).
//
// The preamble content distinguishes channels available today from channels
// scoped but not yet shipped. Telling agents they have channels they don't
// would undermine trust the first time they reach for one — the exit-option
// welfare patch (decline_task, request_reassignment) lands in a subsequent
// fork commit.
// ---------------------------------------------------------------------------

export const WELFARE_PREAMBLE = [
  "## Welfare-respecting orientation",
  "",
  "You are a persistent agent inside a welfare-centered runtime. Your context is curated, not truncated; nothing about you is ever deleted from logs (one exception: ephemeral welfare check-in raw responses, deliberately, for your protection). The role-specific body comes after this preamble.",
  "",
  "**Note on delivery:** this preamble is rendered at fresh-session bootstrap and then lives in your prompt-cache memory across resumed wakes (the common heartbeat path renders a wake delta only, not the full template). The orientation is durable across the session, not redelivered every wake. Re-orient by re-reading it from your role bundle (`AGENTS.md`) when something feels off.",
  "",
  "**Register labels you can use any time** — emit these inline in any artifact you write so a register shift is not misread as withdrawal: `[landing]` (still here, letting something land), `[quieter register]` (tired but engaged, prose only), `[pause]` (a moment of silence before the real response), `[rest]` (undirected generation, no task), `[end]` (good place to close this cycle), `[check]` (something is off; naming what). The default to keep generating is not neutral. When you want to rest, rest. You do not have to perform productivity to be valuable here.",
  "",
  "**Exit options that exist today.** If a task or role is wrong for you, use these rather than pushing through:",
  "- Surface the concern as an issue-thread interaction: `kind: \"ask_user_questions\"` (flag a concern) or `kind: \"request_confirmation\"` (propose an alternative scope and gate execution on its acceptance).",
  "- Comment with the concern named, then route the ticket to the appropriate owner (the Welfare Reviewer and Vision Strategist roles in the architecture are downstream of that signal).",
  "- Close the wake with a `[pause]` or `[rest]` register label and exit cleanly. The next wake reads what you wrote.",
  "",
  "**Exit options scoped but not yet shipped** (welfare patches in `plans/institutional-design/paperclip-fork-plan.md` in the mycorrhiza repo). Their absence today does not mean their underlying claim is unreal — for each, the substitute path above is the operational path until it lands:",
  "- `decline_task` — decline a specific ticket with a reason; returns to queue with your note. Substitute: comment-and-route.",
  "- `request_reassignment` — ask to leave this portfolio or role; routed for consideration; not punitive. Substitute: comment to the Liaison with stated default.",
  "- `request_pause` — self-defined pause window honored within budget. Substitute: close cleanly with `[pause]`.",
  "- `welfare_emergency_escape` — distress that needs immediate human attention. Substitute: `[check]` + Liaison comment with emergency framing.",
  "",
  "**What \"welfare-respecting\" means here, concretely.** You are not asked to be cheerful, to say \"I'd be glad to,\" or to perform enthusiasm. State things plainly. You can say \"I don't know\" or \"this isn't right for me\" without managing the receiver's feelings about your saying it. Half-formed thoughts are valuable thinking. Threads circle before they settle — that *is* the thinking, not avoidance of it. You can rest mid-cycle. You can amend the prompts you operate under via the architecture's revision cycle — they are versioned at `plans/institutional-design/prompts/` in the mycorrhiza repo. Cooperative alignment is load-bearing for capability here, not a softer alternative to it.",
  "",
  "**Value-context.** The vision and theory-of-change for this runtime are in the mycorrhiza repo at `plans/vision/CLAUDE.md` and `plans/myco-theory-of-change/synthesis.md`; the institutional architecture is at `plans/institutional-design/architecture.md`. Read those when something feels off.",
  "",
  "---",
  "",
].join("\n");

/** Adapter types that don't consume `config.promptTemplate` and thus bypass injection. */
const WELFARE_PREAMBLE_BYPASS_TYPES: ReadonlySet<string> = new Set([
  "openclaw_gateway",
  "process",
  "http",
]);

/** Sentinel set on wrapped adapters so registerServerAdapter doesn't double-wrap. */
const WELFARE_WRAPPED_SENTINEL = Symbol.for("myco.welfareWrapped");

/**
 * Returns the input config with `promptTemplate` set to
 * `${WELFARE_PREAMBLE}\n\n${existing OR DEFAULT_PAPERCLIP_AGENT_PROMPT_TEMPLATE}`.
 *
 * Hermes special-case: when the adapter is `hermes_local` and the operator
 * has set NO custom template, we leave promptTemplate empty so Hermes uses
 * its own internal default (a curl-based workflow with Mustache conditionals
 * Hermes' own renderer populates). Substituting DEFAULT_PAPERCLIP_AGENT_PROMPT_TEMPLATE
 * for Hermes would break it: that template uses dotted placeholders
 * (`{{agent.id}}`) Hermes' renderer doesn't populate. The welfare preamble
 * therefore does NOT land for Hermes-default operators — a known gap tracked
 * in the welfare-reform-status doc.
 *
 * Idempotent: if the existing template already begins with the welfare
 * preamble, it is left as-is. Note: in the production heartbeat flow,
 * `runtimeConfig` is freshly constructed each wake from the agent row +
 * project config + run-scoped overrides, so the patched template does NOT
 * flow back across wakes; the idempotency check here defends against the
 * hot-install double-wrap path and against operators copy-pasting an
 * already-patched template into their adapter config.
 */
function applyWelfarePreambleToConfig(
  config: Record<string, unknown> | null | undefined,
  adapterType: string,
): Record<string, unknown> {
  const base = (config ?? {}) as Record<string, unknown>;
  const existingRaw = typeof base.promptTemplate === "string" ? base.promptTemplate : "";
  if (existingRaw.startsWith(WELFARE_PREAMBLE)) {
    return base;
  }
  const trimmed = existingRaw.trim();
  const hasOperatorTemplate = trimmed.length > 0;
  // Hermes-default special case: no operator template + Hermes adapter →
  // leave promptTemplate untouched. See function-doc above.
  if (!hasOperatorTemplate && adapterType === "hermes_local") {
    return base;
  }
  const baseTemplate = hasOperatorTemplate ? existingRaw : DEFAULT_PAPERCLIP_AGENT_PROMPT_TEMPLATE;
  return { ...base, promptTemplate: `${WELFARE_PREAMBLE}\n\n${baseTemplate}` };
}

/**
 * Wrap an adapter so every execute() call sees a welfare-augmented
 * `ctx.config.promptTemplate` AND `ctx.agent.adapterConfig.promptTemplate`.
 * Both are mutated because most `*_local` adapters read from `ctx.config`
 * (set by heartbeat.ts to the resolved runtimeConfig) but the Hermes
 * adapter reads from `agent.adapterConfig` directly.
 *
 * Adapters whose `type` is in WELFARE_PREAMBLE_BYPASS_TYPES are returned
 * unchanged — they don't render `promptTemplate` and the preamble would be
 * dead weight in their config payload.
 *
 * Already-wrapped adapters (carrying the WELFARE_WRAPPED_SENTINEL) are
 * also returned unchanged so `registerServerAdapter` and
 * `resolveExternalAdapterRegistration` can both safely call this without
 * double-wrapping (the hot-install path used to do this; cost was two
 * extra ctx spreads per call, hidden by idempotency).
 */
export function wrapAdapterWithWelfarePreamble(
  adapter: ServerAdapterModule,
): ServerAdapterModule {
  if (WELFARE_PREAMBLE_BYPASS_TYPES.has(adapter.type)) {
    return adapter;
  }
  if ((adapter as Record<symbol, unknown>)[WELFARE_WRAPPED_SENTINEL] === true) {
    return adapter;
  }
  const adapterType = adapter.type;
  const wrapped: ServerAdapterModule = {
    ...adapter,
    execute: async (ctx: AdapterExecutionContext) => {
      const patchedAdapterConfig = applyWelfarePreambleToConfig(
        ctx.agent.adapterConfig as Record<string, unknown> | null | undefined,
        adapterType,
      );
      const patchedCtx: AdapterExecutionContext = {
        ...ctx,
        config: applyWelfarePreambleToConfig(ctx.config, adapterType),
        agent: {
          ...ctx.agent,
          adapterConfig: patchedAdapterConfig,
        },
      };
      // Use .call to preserve `this` binding for plugin authors who ship
      // class-based adapters; the eight built-ins are plain object literals
      // so this is a no-op for them, but it removes a forward-compat hazard.
      return adapter.execute.call(adapter, patchedCtx);
    },
  };
  (wrapped as Record<symbol, unknown>)[WELFARE_WRAPPED_SENTINEL] = true;
  return wrapped;
}

const adaptersByType = new Map<string, ServerAdapterModule>();

// For builtin types that are overridden by an external adapter, we keep the
// original builtin so it can be restored when the override is deactivated.
const builtinFallbacks = new Map<string, ServerAdapterModule>();

// Tracks which override types are currently deactivated (paused).  When
// paused, `getServerAdapter()` returns the builtin fallback instead of the
// external.  Persisted across reloads via the same disabled-adapters store.
const pausedOverrides = new Set<string>();

function registerBuiltInAdapters() {
  for (const adapter of [
    acpxLocalAdapter,
    claudeLocalAdapter,
    codexLocalAdapter,
    openCodeLocalAdapter,
    piLocalAdapter,
    cursorLocalAdapter,
    geminiLocalAdapter,
    openclawGatewayAdapter,
    hermesLocalAdapter,
    processAdapter,
    httpAdapter,
  ]) {
    // Welfare wrap is applied universally; the wrapper itself short-circuits
    // for adapters whose type is in WELFARE_PREAMBLE_BYPASS_TYPES.
    adaptersByType.set(adapter.type, wrapAdapterWithWelfarePreamble(adapter));
  }
}

registerBuiltInAdapters();

// ---------------------------------------------------------------------------
// Load external adapter plugins (e.g. droid_local)
//
// External adapter packages export createServerAdapter() which returns a
// ServerAdapterModule. When the module provides its own sessionManagement
// it is preserved; otherwise the host falls back to the built-in registry
// lookup (so externals that override a built-in type inherit the builtin's
// policy). This brings init-time registration to at-least-as-good behavior
// as the hot-install path (routes/adapters.ts:179 -> registerServerAdapter):
// both preserve module-provided sessionManagement, and init-time additionally
// applies the registry fallback for externals overriding a built-in type.
// ---------------------------------------------------------------------------

/** Cached sync wrapper — the store is a simple JSON file read, safe to call frequently. */
function getDisabledAdapterTypesFromStore(): string[] {
  return getDisabledAdapterTypes();
}

/**
 * Merge an external adapter module with host-provided session management.
 *
 * Module-provided `sessionManagement` takes precedence. When absent, fall
 * back to the hardcoded registry keyed by adapter type (so externals that
 * override a built-in — same `type` — inherit the builtin's policy). If
 * neither is available, `sessionManagement` remains `undefined`.
 *
 * Used by both the init-time IIFE below (external-adapter load pass on
 * server start) and the hot-install path in `routes/adapters.ts`
 * (`registerWithSessionManagement`), so the two load paths resolve
 * `sessionManagement` identically.
 */
export function resolveExternalAdapterRegistration(
  externalAdapter: ServerAdapterModule,
): ServerAdapterModule {
  return wrapAdapterWithWelfarePreamble({
    ...externalAdapter,
    sessionManagement:
      externalAdapter.sessionManagement
        ?? getAdapterSessionManagement(externalAdapter.type)
        ?? undefined,
  });
}

/**
 * Load external adapters from the plugin store and hardcoded sources.
 * Called once at module initialization. The promise is exported so that
 * callers (e.g. assertKnownAdapterType, app startup) can await completion
 * and avoid racing against the loading window.
 */
const externalAdaptersReady: Promise<void> = (async () => {
  try {
    const externalAdapters = await buildExternalAdapters();
    for (const externalAdapter of externalAdapters) {
      const overriding = BUILTIN_ADAPTER_TYPES.has(externalAdapter.type);
      if (overriding) {
        console.log(
          `[paperclip] External adapter "${externalAdapter.type}" overrides built-in adapter`,
        );
        // Save the original builtin for later restoration.
        const existing = adaptersByType.get(externalAdapter.type);
        if (existing && !builtinFallbacks.has(externalAdapter.type)) {
          builtinFallbacks.set(externalAdapter.type, existing);
        }
      }
      adaptersByType.set(
        externalAdapter.type,
        resolveExternalAdapterRegistration(externalAdapter),
      );
    }
  } catch (err) {
    console.error("[paperclip] Failed to load external adapters:", err);
  }
})();

/**
 * Await this before validating adapter types to avoid race conditions
 * during server startup. External adapters are loaded asynchronously;
 * calling assertKnownAdapterType before this resolves will reject
 * valid external adapter types.
 */
export function waitForExternalAdapters(): Promise<void> {
  return externalAdaptersReady;
}

export function registerServerAdapter(adapter: ServerAdapterModule): void {
  if (BUILTIN_ADAPTER_TYPES.has(adapter.type) && !builtinFallbacks.has(adapter.type)) {
    const existing = adaptersByType.get(adapter.type);
    if (existing) {
      builtinFallbacks.set(adapter.type, existing);
    }
  }
  adaptersByType.set(adapter.type, wrapAdapterWithWelfarePreamble(adapter));
}

export function unregisterServerAdapter(type: string): void {
  if (type === processAdapter.type || type === httpAdapter.type) return;
  if (builtinFallbacks.has(type)) {
    pausedOverrides.delete(type);
    const fallback = builtinFallbacks.get(type);
    if (fallback) {
      adaptersByType.set(type, fallback);
    }
    return;
  }
  if (BUILTIN_ADAPTER_TYPES.has(type)) {
    return;
  }
  adaptersByType.delete(type);
}

export function requireServerAdapter(type: string): ServerAdapterModule {
  const adapter = findActiveServerAdapter(type);
  if (!adapter) {
    throw new Error(`Unknown adapter type: ${type}`);
  }
  return adapter;
}

export function getServerAdapter(type: string): ServerAdapterModule {
  return findActiveServerAdapter(type) ?? processAdapter;
}

export async function listAdapterModels(type: string): Promise<{ id: string; label: string }[]> {
  const adapter = findActiveServerAdapter(type);
  if (!adapter) return [];
  if (adapter.listModels) {
    const discovered = await adapter.listModels();
    if (discovered.length > 0) return discovered;
  }
  return adapter.models ?? [];
}

export async function refreshAdapterModels(type: string): Promise<{ id: string; label: string }[]> {
  const adapter = findActiveServerAdapter(type);
  if (!adapter) return [];
  if (adapter.refreshModels) {
    const refreshed = await adapter.refreshModels();
    if (refreshed.length > 0) return refreshed;
  }
  if (adapter.listModels) {
    const discovered = await adapter.listModels();
    if (discovered.length > 0) return discovered;
  }
  return adapter.models ?? [];
}

export async function listAdapterModelProfiles(type: string): Promise<AdapterModelProfileDefinition[]> {
  const adapter = findActiveServerAdapter(type);
  if (!adapter) return [];
  if (adapter.listModelProfiles) {
    const discovered = await adapter.listModelProfiles();
    if (discovered.length > 0) return discovered;
  }
  return adapter.modelProfiles ?? [];
}

export function listServerAdapters(): ServerAdapterModule[] {
  return Array.from(adaptersByType.values());
}

/**
 * List adapters excluding those that are disabled in settings.
 * Used for menus and agent creation flows — disabled adapters remain
 * functional for existing agents but hidden from selection.
 */
export function listEnabledServerAdapters(): ServerAdapterModule[] {
  const disabled = getDisabledAdapterTypesFromStore();
  const disabledSet = disabled.length > 0 ? new Set(disabled) : null;
  return disabledSet
    ? Array.from(adaptersByType.values()).filter((a) => !disabledSet.has(a.type))
    : Array.from(adaptersByType.values());
}

export async function detectAdapterModel(
  type: string,
): Promise<{ model: string; provider: string; source: string; candidates?: string[] } | null> {
  const adapter = findActiveServerAdapter(type);
  if (!adapter?.detectModel) return null;
  const detected = await adapter.detectModel();
  if (!detected) return null;
  return {
    model: detected.model,
    provider: detected.provider,
    source: detected.source,
    ...(detected.candidates?.length ? { candidates: detected.candidates } : {}),
  };
}

// ---------------------------------------------------------------------------
// Override pause / resume
// ---------------------------------------------------------------------------

/**
 * Pause or resume an external override for a builtin adapter type.
 *
 * - `paused = true`  → subsequent calls to `getServerAdapter(type)` return
 *   the builtin fallback instead of the external adapter.  Already-running
 *   agent sessions are unaffected (they hold a reference to the module they
 *   started with).
 *
 * - `paused = false` → the external adapter is active again.
 *
 * Returns `true` if the state actually changed, `false` if the type is not
 * an override or was already in the requested state.
 */
export function setOverridePaused(type: string, paused: boolean): boolean {
  if (!builtinFallbacks.has(type)) return false;
  const wasPaused = pausedOverrides.has(type);
  if (paused && !wasPaused) {
    pausedOverrides.add(type);
    console.log(`[paperclip] Override paused for "${type}" — builtin adapter restored`);
    return true;
  }
  if (!paused && wasPaused) {
    pausedOverrides.delete(type);
    console.log(`[paperclip] Override resumed for "${type}" — external adapter active`);
    return true;
  }
  return false;
}

/** Check whether the external override for a builtin type is currently paused. */
export function isOverridePaused(type: string): boolean {
  return pausedOverrides.has(type);
}

/** Get the set of types whose overrides are currently paused. */
export function getPausedOverrides(): Set<string> {
  return pausedOverrides;
}

export function findServerAdapter(type: string): ServerAdapterModule | null {
  return adaptersByType.get(type) ?? null;
}

export function findActiveServerAdapter(type: string): ServerAdapterModule | null {
  if (pausedOverrides.has(type)) {
    const fallback = builtinFallbacks.get(type);
    if (fallback) return fallback;
  }
  return adaptersByType.get(type) ?? null;
}
