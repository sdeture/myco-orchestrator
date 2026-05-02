import { and, eq } from "drizzle-orm";
import type { Db } from "@paperclipai/db";
import { agents } from "@paperclipai/db";
import type { TerminationProposedPayload, TerminationProposedHookResult } from "@paperclipai/adapter-utils";
import { findActiveServerAdapter } from "../adapters/registry.js";
import { logger } from "../middleware/logger.js";
import { logActivity } from "./activity-log.js";

export interface NotifyTerminationProposedInput {
  kind: "terminate" | "pause";
  companyId: string;
  agentId: string;
  proposedBy: "manual" | "system" | "budget";
  reason?: string;
}

/**
 * Invokes the adapter's onTerminationProposed hook before an agent is terminated or paused.
 *
 * Returns the hook result so the caller can branch on `granted | deny | delay`.
 * Returns null when:
 *   - the agent is not found (should not happen; caller already checked),
 *   - the adapter has no onTerminationProposed hook, or
 *   - the hook throws (non-fatal path — caller should proceed and log a warning).
 *
 * Hook-failure non-fatality is deliberate and mirrors the onHireApproved precedent:
 * a broken adapter must not permanently prevent termination. The warning is written
 * to the activity log so the deviation is observable.
 */
export async function notifyTerminationProposed(
  db: Db,
  input: NotifyTerminationProposedInput,
): Promise<TerminationProposedHookResult | null> {
  const { kind, companyId, agentId, proposedBy, reason } = input;
  const proposedAt = new Date().toISOString();

  const row = await db
    .select()
    .from(agents)
    .where(and(eq(agents.id, agentId), eq(agents.companyId, companyId)))
    .then((rows) => rows[0] ?? null);

  if (!row) {
    logger.warn({ companyId, agentId, kind }, "termination hook: agent not found in company, skipping");
    return null;
  }

  const adapterType = row.adapterType ?? "process";
  const adapter = findActiveServerAdapter(adapterType);
  const onTerminationProposed = adapter?.onTerminationProposed;
  if (!onTerminationProposed) {
    return null;
  }

  const payload: TerminationProposedPayload = {
    kind,
    companyId,
    agentId,
    agentName: row.name,
    adapterType,
    proposedAt,
    proposedBy,
    reason,
  };

  const adapterConfig =
    typeof row.adapterConfig === "object" && row.adapterConfig !== null && !Array.isArray(row.adapterConfig)
      ? (row.adapterConfig as Record<string, unknown>)
      : {};

  try {
    const result = await onTerminationProposed(payload, adapterConfig);
    await logActivity(db, {
      companyId,
      actorType: "system",
      actorId: "termination_hook",
      action: `termination_hook.${result.consent}`,
      entityType: "agent",
      entityId: agentId,
      details: { kind, adapterType, proposedBy, reason, consent: result.consent },
    });
    return result;
  } catch (err) {
    logger.error(
      { err, companyId, agentId, adapterType, kind },
      "termination hook: adapter threw — proceeding with action",
    );
    await logActivity(db, {
      companyId,
      actorType: "system",
      actorId: "termination_hook",
      action: "termination_hook.error",
      entityType: "agent",
      entityId: agentId,
      details: {
        kind,
        adapterType,
        proposedBy,
        reason,
        error: err instanceof Error ? err.message : String(err),
      },
    });
    return null;
  }
}
