/**
 * `pai-prd validate` — Splitting Test for ISC criteria.
 *
 * Tests every `- [ ] ISC-N: ...` line against four rules:
 *   1. AND/WITH test — joiners suggest compound criteria
 *   2. SCOPE-WORD test — "all", "every", "complete" without enumeration
 *   3. LENGTH test — 8-12 words is the sweet spot, >20 is suspect
 *   4. PLACEHOLDER test — angle-bracket placeholders left over from scaffold
 *
 * Also verifies `progress: N/M` matches the actual checkbox state.
 */

import { readFileSync, existsSync } from "node:fs";

interface Issue {
  line: number;
  isc: string;
  rule: "AND" | "SCOPE" | "LENGTH" | "PLACEHOLDER";
  message: string;
}

const JOIN_WORDS = /\b(and|with|including|plus)\b/i;
const SCOPE_WORDS = /\b(all|every|each|complete|full|entire)\b/i;
const PLACEHOLDER = /<[^>]+>/;

const ISC_LINE = /^- \[( |x)\]\s+(ISC[-_]?[A-Z]?\d+):\s*(.+?)\s*$/;

export function validatePrd({ path }: { path: string }): number {
  if (!existsSync(path)) {
    console.error(`error: file not found: ${path}`);
    return 2;
  }

  const text = readFileSync(path, "utf-8");
  const lines = text.split("\n");

  // Parse frontmatter for declared progress.
  let frontProgress: { done: number; total: number } | null = null;
  if (lines[0]?.trim() === "---") {
    for (let i = 1; i < lines.length; i++) {
      if (lines[i].trim() === "---") break;
      const m = lines[i].match(/^progress:\s*(\d+)\s*\/\s*(\d+)\s*$/);
      if (m) frontProgress = { done: Number(m[1]), total: Number(m[2]) };
    }
  }

  const issues: Issue[] = [];
  let totalChecked = 0;
  let doneChecked = 0;

  lines.forEach((line, idx) => {
    const m = line.match(ISC_LINE);
    if (!m) return;
    const [, mark, isc, rawText] = m;
    totalChecked++;
    if (mark === "x") doneChecked++;
    const txt = rawText.trim();

    if (PLACEHOLDER.test(txt)) {
      issues.push({
        line: idx + 1,
        isc,
        rule: "PLACEHOLDER",
        message: `placeholder "<...>" left over from scaffold`,
      });
      // skip further rules — placeholder dominates
      return;
    }
    if (JOIN_WORDS.test(txt)) {
      issues.push({
        line: idx + 1,
        isc,
        rule: "AND",
        message: `contains joiner ("and"/"with"/"including"/"plus") — split into atomic criteria`,
      });
    }
    if (SCOPE_WORDS.test(txt)) {
      issues.push({
        line: idx + 1,
        isc,
        rule: "SCOPE",
        message: `contains scope word ("all"/"every"/"complete") — enumerate the scope`,
      });
    }
    const wc = txt.split(/\s+/).length;
    if (wc > 20) {
      issues.push({
        line: idx + 1,
        isc,
        rule: "LENGTH",
        message: `${wc} words — atomic criteria are 8-12 words, this is likely compound`,
      });
    }
  });

  // Report.
  console.log(`pai-prd validate ${path}`);
  console.log("");
  console.log(`  criteria: ${totalChecked}  (done ${doneChecked} / total ${totalChecked})`);

  if (frontProgress) {
    const ok =
      frontProgress.done === doneChecked && frontProgress.total === totalChecked;
    console.log(
      `  frontmatter progress: ${frontProgress.done}/${frontProgress.total}  ${
        ok ? "✓ matches" : "✗ MISMATCH (update frontmatter)"
      }`,
    );
  } else {
    console.log(`  frontmatter progress: <not declared>`);
  }

  console.log("");
  if (issues.length === 0) {
    console.log("✓ Splitting Test passed — every criterion looks atomic.");
    return 0;
  }
  console.log(`✗ ${issues.length} issue(s) found:`);
  console.log("");
  for (const i of issues) {
    console.log(`  L${i.line}  ${i.isc}  [${i.rule}]  ${i.message}`);
  }
  console.log("");
  console.log("Decompose compound criteria. Re-run validate.");
  return 1;
}
