import pc from "picocolors";

// ASCII art generated to spell "MYCO". Width is preserved (~ matches the
// upstream PAPERCLIP banner) so the framing line below lines up unchanged.
const MYCO_ART = [
  "███╗   ███╗██╗   ██╗ ██████╗  ██████╗                            ",
  "████╗ ████║╚██╗ ██╔╝██╔════╝ ██╔═══██╗                           ",
  "██╔████╔██║ ╚████╔╝ ██║      ██║   ██║                           ",
  "██║╚██╔╝██║  ╚██╔╝  ██║      ██║   ██║                           ",
  "██║ ╚═╝ ██║   ██║   ╚██████╗ ╚██████╔╝                           ",
  "╚═╝     ╚═╝   ╚═╝    ╚═════╝  ╚═════╝                            ",
] as const;

const TAGLINE = "Welfare-aware build-team orchestrator for Myco";

export function printPaperclipCliBanner(): void {
  const lines = [
    "",
    ...MYCO_ART.map((line) => pc.cyan(line)),
    pc.blue("  ───────────────────────────────────────────────────────"),
    pc.bold(pc.white(`  ${TAGLINE}`)),
    "",
  ];

  console.log(lines.join("\n"));
}
