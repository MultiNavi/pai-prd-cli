/**
 * `pai-prd init` — scaffold a new PRD.md skeleton.
 */

import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const EFFORT_FLOORS: Record<string, number> = {
  standard: 8,
  extended: 16,
  advanced: 24,
  deep: 40,
  comprehensive: 64,
};

export function initPrd({
  slug,
  effort,
  cwd,
}: {
  slug: string;
  effort: string;
  cwd: string;
}): number {
  if (!EFFORT_FLOORS[effort]) {
    console.error(
      `error: unknown effort "${effort}". Valid: ${Object.keys(EFFORT_FLOORS).join(", ")}`,
    );
    return 2;
  }

  // Slug is used as both directory name and the `slug:` frontmatter field.
  const cleanSlug = slug.trim().replace(/[^a-zA-Z0-9_-]/g, "-");
  const dir = join(cwd, "MEMORY", "WORK", cleanSlug);
  const file = join(dir, "PRD.md");

  if (existsSync(file)) {
    console.error(`error: PRD already exists at ${file}`);
    return 1;
  }

  mkdirSync(dir, { recursive: true });

  const now = new Date().toISOString();
  const floor = EFFORT_FLOORS[effort];

  const body = `---
task: ${cleanSlug.replace(/-/g, " ")}
slug: ${cleanSlug}
effort: ${effort}
phase: observe
progress: 0/0
mode: interactive
started: ${now}
updated: ${now}
---

## Context

> Describe what this PRD is about, why it matters, what was requested,
> and what was explicitly NOT requested.

## Criteria

> Atomic ideal-state criteria. Each criterion must pass the Splitting Test:
>   1. No "and" / "with" joining two verifiable things
>   2. Independent failure test
>   3. No scope words ("all", "every", "complete") without enumeration
>   4. One domain boundary per criterion
>
> Effort tier "${effort}" requires at least ${floor} criteria.

- [ ] ISC-1: <atomic, verifiable end-state>
- [ ] ISC-2: <atomic, verifiable end-state>

## Decisions

> Non-obvious decisions made during BUILD/EXECUTE.

## Verification

> Evidence that each criterion is satisfied.
`;

  writeFileSync(file, body, "utf-8");
  console.log(`✓ PRD scaffolded at ${file}`);
  console.log(`  effort: ${effort} (ISC floor: ${floor})`);
  console.log(`  next:   pai-prd validate ${file}`);
  return 0;
}
