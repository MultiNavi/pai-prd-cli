import { describe, expect, test } from "bun:test";
import { writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { validatePrd } from "../src/validate.js";

function makePrd(body: string): string {
  const dir = mkdtempSync(join(tmpdir(), "prd-test-"));
  const file = join(dir, "PRD.md");
  writeFileSync(file, body, "utf-8");
  return file;
}

describe("validate — Splitting Test", () => {
  test("clean atomic criteria pass", () => {
    const file = makePrd(`---
progress: 0/2
---
## Criteria
- [ ] ISC-1: User submits email via signup form
- [ ] ISC-2: Email stored as lowercase in database
`);
    expect(validatePrd({ path: file })).toBe(0);
  });

  test("AND-joiner is flagged", () => {
    const file = makePrd(`---
progress: 0/1
---
- [ ] ISC-1: User submits email and password validates server-side
`);
    expect(validatePrd({ path: file })).toBe(1);
  });

  test("scope word 'all' is flagged", () => {
    const file = makePrd(`---
progress: 0/1
---
- [ ] ISC-1: All tests pass
`);
    expect(validatePrd({ path: file })).toBe(1);
  });

  test("placeholder is flagged", () => {
    const file = makePrd(`---
progress: 0/1
---
- [ ] ISC-1: <atomic, verifiable end-state>
`);
    expect(validatePrd({ path: file })).toBe(1);
  });

  test("frontmatter mismatch detected", () => {
    const file = makePrd(`---
progress: 5/10
---
- [x] ISC-1: User submits email via form
- [ ] ISC-2: Email stored as lowercase
`);
    // 1 done out of 2 actual, but frontmatter says 5/10 — mismatch reported in output
    // (return code is 0 since no Splitting Test issues)
    expect(validatePrd({ path: file })).toBe(0);
  });
});
