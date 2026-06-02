export type TestResult = {
  scenario: string;
  name: string;
  status: "PASS" | "FAIL" | "SKIP";
  message?: string;
  details?: Record<string, unknown>;
};

const results: TestResult[] = [];

export function record(r: TestResult) {
  results.push(r);
}

export function getResults() {
  return [...results];
}

export function clearResults() {
  results.length = 0;
}

export function formatReport(): string {
  const lines: string[] = [
    "# MEYSU Integration Test Raporu",
    "",
    `Tarih: ${new Date().toISOString()}`,
    "",
  ];
  const byScenario = new Map<string, TestResult[]>();
  for (const r of results) {
    if (!byScenario.has(r.scenario)) byScenario.set(r.scenario, []);
    byScenario.get(r.scenario)!.push(r);
  }
  let pass = 0;
  let fail = 0;
  let skip = 0;
  for (const r of results) {
    if (r.status === "PASS") pass++;
    else if (r.status === "FAIL") fail++;
    else skip++;
  }
  lines.push(`## Özet: ${pass} PASS / ${fail} FAIL / ${skip} SKIP`, "");

  for (const [scenario, items] of byScenario) {
    lines.push(`## ${scenario}`, "");
    lines.push("| Test | Durum | Mesaj |");
    lines.push("|------|-------|-------|");
    for (const t of items) {
      const msg = (t.message || "").replace(/\|/g, "\\|").slice(0, 120);
      lines.push(`| ${t.name} | **${t.status}** | ${msg} |`);
      if (t.details && Object.keys(t.details).length) {
        lines.push("", "```json", JSON.stringify(t.details, null, 2), "```", "");
      }
    }
    lines.push("");
  }
  return lines.join("\n");
}
