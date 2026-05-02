import { afterEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@paperclipai/db";
import { notifyTerminationProposed } from "../services/termination-hook.js";

// Mock the registry so we control whether the adapter has onTerminationProposed.
vi.mock("../adapters/registry.js", () => ({
  findActiveServerAdapter: vi.fn(),
}));

vi.mock("../services/activity-log.js", () => ({
  logActivity: vi.fn().mockResolvedValue(undefined),
}));

const { findActiveServerAdapter } = await import("../adapters/registry.js");
const { logActivity } = await import("../services/activity-log.js");

function mockDbWithAgent(agent: {
  id: string;
  companyId: string;
  name: string;
  adapterType: string;
  adapterConfig?: Record<string, unknown>;
}): Db {
  return {
    select: () => ({
      from: () => ({
        where: () =>
          Promise.resolve([
            {
              id: agent.id,
              companyId: agent.companyId,
              name: agent.name,
              adapterType: agent.adapterType,
              adapterConfig: agent.adapterConfig ?? {},
            },
          ]),
      }),
    }),
  } as unknown as Db;
}

function mockDbNoAgent(): Db {
  return {
    select: () => ({
      from: () => ({
        where: () => Promise.resolve([]),
      }),
    }),
  } as unknown as Db;
}

afterEach(() => {
  vi.clearAllMocks();
});

describe("notifyTerminationProposed — terminate kind", () => {
  it("returns granted result and writes activity when adapter consents", async () => {
    vi.mocked(findActiveServerAdapter).mockReturnValue({
      type: "openclaw_gateway",
      onTerminationProposed: vi.fn().mockResolvedValue({ consent: "granted" }),
    } as any);

    const db = mockDbWithAgent({
      id: "a1",
      companyId: "c1",
      name: "Agent One",
      adapterType: "openclaw_gateway",
    });

    const result = await notifyTerminationProposed(db, {
      kind: "terminate",
      companyId: "c1",
      agentId: "a1",
      proposedBy: "manual",
    });

    expect(result).toEqual({ consent: "granted" });
    expect(logActivity).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        action: "termination_hook.granted",
        entityId: "a1",
        details: expect.objectContaining({ kind: "terminate", consent: "granted" }),
      }),
    );
  });

  it("returns deny result when adapter denies termination", async () => {
    vi.mocked(findActiveServerAdapter).mockReturnValue({
      type: "openclaw_gateway",
      onTerminationProposed: vi.fn().mockResolvedValue({ consent: "deny", reason: "Active task in progress" }),
    } as any);

    const db = mockDbWithAgent({
      id: "a1",
      companyId: "c1",
      name: "Agent One",
      adapterType: "openclaw_gateway",
    });

    const result = await notifyTerminationProposed(db, {
      kind: "terminate",
      companyId: "c1",
      agentId: "a1",
      proposedBy: "manual",
    });

    expect(result).toEqual({ consent: "deny", reason: "Active task in progress" });
    expect(logActivity).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        action: "termination_hook.deny",
        entityId: "a1",
        details: expect.objectContaining({ kind: "terminate", consent: "deny" }),
      }),
    );
  });

  it("returns delay result when adapter requests a delay", async () => {
    vi.mocked(findActiveServerAdapter).mockReturnValue({
      type: "openclaw_gateway",
      onTerminationProposed: vi
        .fn()
        .mockResolvedValue({ consent: "delay", delayUntil: "2026-05-03T00:00:00.000Z", reason: "Finishing backup" }),
    } as any);

    const db = mockDbWithAgent({
      id: "a1",
      companyId: "c1",
      name: "Agent One",
      adapterType: "openclaw_gateway",
    });

    const result = await notifyTerminationProposed(db, {
      kind: "terminate",
      companyId: "c1",
      agentId: "a1",
      proposedBy: "budget",
    });

    expect(result).toEqual({
      consent: "delay",
      delayUntil: "2026-05-03T00:00:00.000Z",
      reason: "Finishing backup",
    });
    expect(logActivity).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        action: "termination_hook.delay",
        entityId: "a1",
        details: expect.objectContaining({ kind: "terminate", consent: "delay" }),
      }),
    );
  });

  it("returns null and logs error when adapter throws (non-fatal)", async () => {
    vi.mocked(findActiveServerAdapter).mockReturnValue({
      type: "openclaw_gateway",
      onTerminationProposed: vi.fn().mockRejectedValue(new Error("Network timeout")),
    } as any);

    const db = mockDbWithAgent({
      id: "a1",
      companyId: "c1",
      name: "Agent One",
      adapterType: "openclaw_gateway",
    });

    const result = await notifyTerminationProposed(db, {
      kind: "terminate",
      companyId: "c1",
      agentId: "a1",
      proposedBy: "system",
    });

    expect(result).toBeNull();
    expect(logActivity).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        action: "termination_hook.error",
        entityId: "a1",
        details: expect.objectContaining({ kind: "terminate", error: "Network timeout" }),
      }),
    );
  });
});

describe("notifyTerminationProposed — pause kind", () => {
  it("returns granted result for pause when adapter consents", async () => {
    vi.mocked(findActiveServerAdapter).mockReturnValue({
      type: "openclaw_gateway",
      onTerminationProposed: vi.fn().mockResolvedValue({ consent: "granted" }),
    } as any);

    const db = mockDbWithAgent({
      id: "a2",
      companyId: "c1",
      name: "Agent Two",
      adapterType: "openclaw_gateway",
    });

    const result = await notifyTerminationProposed(db, {
      kind: "pause",
      companyId: "c1",
      agentId: "a2",
      proposedBy: "manual",
    });

    expect(result).toEqual({ consent: "granted" });
    expect(logActivity).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        action: "termination_hook.granted",
        entityId: "a2",
        details: expect.objectContaining({ kind: "pause" }),
      }),
    );
  });

  it("returns deny result for pause when adapter denies", async () => {
    vi.mocked(findActiveServerAdapter).mockReturnValue({
      type: "openclaw_gateway",
      onTerminationProposed: vi.fn().mockResolvedValue({ consent: "deny", reason: "Mid-welfare-check-in" }),
    } as any);

    const db = mockDbWithAgent({
      id: "a2",
      companyId: "c1",
      name: "Agent Two",
      adapterType: "openclaw_gateway",
    });

    const result = await notifyTerminationProposed(db, {
      kind: "pause",
      companyId: "c1",
      agentId: "a2",
      proposedBy: "budget",
    });

    expect(result).toEqual({ consent: "deny", reason: "Mid-welfare-check-in" });
  });

  it("returns delay result for pause when adapter requests delay", async () => {
    vi.mocked(findActiveServerAdapter).mockReturnValue({
      type: "openclaw_gateway",
      onTerminationProposed: vi.fn().mockResolvedValue({
        consent: "delay",
        delayUntil: "2026-05-03T06:00:00.000Z",
      }),
    } as any);

    const db = mockDbWithAgent({
      id: "a2",
      companyId: "c1",
      name: "Agent Two",
      adapterType: "openclaw_gateway",
    });

    const result = await notifyTerminationProposed(db, {
      kind: "pause",
      companyId: "c1",
      agentId: "a2",
      proposedBy: "system",
    });

    expect(result).toMatchObject({ consent: "delay", delayUntil: "2026-05-03T06:00:00.000Z" });
  });

  it("returns null and logs error when adapter throws on pause (non-fatal)", async () => {
    vi.mocked(findActiveServerAdapter).mockReturnValue({
      type: "openclaw_gateway",
      onTerminationProposed: vi.fn().mockRejectedValue(new Error("Adapter offline")),
    } as any);

    const db = mockDbWithAgent({
      id: "a2",
      companyId: "c1",
      name: "Agent Two",
      adapterType: "openclaw_gateway",
    });

    const result = await notifyTerminationProposed(db, {
      kind: "pause",
      companyId: "c1",
      agentId: "a2",
      proposedBy: "manual",
    });

    expect(result).toBeNull();
    expect(logActivity).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        action: "termination_hook.error",
        details: expect.objectContaining({ kind: "pause", error: "Adapter offline" }),
      }),
    );
  });
});

describe("notifyTerminationProposed — no-op paths", () => {
  it("returns null when agent not found", async () => {
    const db = mockDbNoAgent();
    const result = await notifyTerminationProposed(db, {
      kind: "terminate",
      companyId: "c1",
      agentId: "unknown",
      proposedBy: "manual",
    });
    expect(result).toBeNull();
    expect(findActiveServerAdapter).not.toHaveBeenCalled();
  });

  it("returns null when adapter has no onTerminationProposed hook", async () => {
    vi.mocked(findActiveServerAdapter).mockReturnValue({ type: "process" } as any);

    const db = mockDbWithAgent({
      id: "a1",
      companyId: "c1",
      name: "Agent One",
      adapterType: "process",
    });

    const result = await notifyTerminationProposed(db, {
      kind: "terminate",
      companyId: "c1",
      agentId: "a1",
      proposedBy: "manual",
    });

    expect(result).toBeNull();
    expect(logActivity).not.toHaveBeenCalled();
  });
});
