import fs from "node:fs/promises";

// myco-orchestrator: the upstream "ceo" bundle has been renamed to
// "director" on disk and rewritten to match Myco's institutional architecture
// (see plans/institutional-design/architecture.md §3.4). The DB role
// identifier is left as "ceo" for now — renaming it requires a migration
// and many code-path updates and is tracked as a future ticket. When an
// agent has DB role="ceo" we route them to the director bundle here.
const DEFAULT_AGENT_BUNDLE_FILES = {
  default: ["AGENTS.md"],
  director: ["AGENTS.md", "HEARTBEAT.md", "SOUL.md", "TOOLS.md", "PORTFOLIO.md", "README.md"],
} as const;

type DefaultAgentBundleRole = keyof typeof DEFAULT_AGENT_BUNDLE_FILES;

function resolveDefaultAgentBundleUrl(role: DefaultAgentBundleRole, fileName: string) {
  return new URL(`../onboarding-assets/${role}/${fileName}`, import.meta.url);
}

export async function loadDefaultAgentInstructionsBundle(role: DefaultAgentBundleRole): Promise<Record<string, string>> {
  const fileNames = DEFAULT_AGENT_BUNDLE_FILES[role];
  const entries = await Promise.all(
    fileNames.map(async (fileName) => {
      const content = await fs.readFile(resolveDefaultAgentBundleUrl(role, fileName), "utf8");
      return [fileName, content] as const;
    }),
  );
  return Object.fromEntries(entries);
}

export function resolveDefaultAgentInstructionsBundleRole(role: string): DefaultAgentBundleRole {
  return role === "ceo" ? "director" : "default";
}
