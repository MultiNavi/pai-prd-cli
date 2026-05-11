#!/usr/bin/env node
/**
 * pai-prd — scaffold and validate PRDs against the Splitting Test.
 *
 * Usage:
 *   pai-prd init  <slug>  [--effort standard|extended|advanced|deep|comprehensive]
 *   pai-prd validate <path>
 *   pai-prd --help
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { resolve, join } from "node:path";
import { initPrd } from "./init.js";
import { validatePrd } from "./validate.js";

const HELP = `pai-prd — scaffold and validate PRDs against the Splitting Test.

USAGE
  pai-prd init <slug> [--effort <tier>]
  pai-prd validate <path-to-PRD.md>
  pai-prd --help | -h
  pai-prd --version | -v

COMMANDS
  init       Create a new PRD.md skeleton with frontmatter + 4 sections.
  validate   Run the Splitting Test on every ISC criterion in a PRD.

OPTIONS
  --effort   standard | extended | advanced | deep | comprehensive
             Defaults to "standard". Sets the ISC count gate floor.

EXAMPLES
  pai-prd init feat-user-onboarding --effort advanced
  pai-prd validate ./MEMORY/WORK/20260515-onboarding/PRD.md

DOCS  https://github.com/MultiNavi/pai-prd-cli
`;

function readPkgVersion(): string {
  try {
    // dist sits at <root>/dist/cli.js, package.json at <root>/package.json
    const candidates = [
      resolve(import.meta.url.replace("file://", ""), "../../package.json"),
      resolve(process.cwd(), "package.json"),
    ];
    for (const p of candidates) {
      if (existsSync(p)) {
        const pkg = JSON.parse(readFileSync(p, "utf-8"));
        if (pkg.name === "pai-prd-cli") return pkg.version ?? "0.0.0";
      }
    }
  } catch {
    /* ignore */
  }
  return "0.1.0";
}

function parseArgs(argv: string[]): {
  cmd: string | null;
  positional: string[];
  flags: Record<string, string | boolean>;
} {
  const flags: Record<string, string | boolean> = {};
  const positional: string[] = [];
  let cmd: string | null = null;

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith("-")) {
        flags[key] = next;
        i++;
      } else {
        flags[key] = true;
      }
    } else if (a.startsWith("-")) {
      flags[a.slice(1)] = true;
    } else if (!cmd) {
      cmd = a;
    } else {
      positional.push(a);
    }
  }

  return { cmd, positional, flags };
}

async function main(): Promise<number> {
  const argv = process.argv.slice(2);
  const { cmd, positional, flags } = parseArgs(argv);

  if (flags.help || flags.h || cmd === "help" || (!cmd && argv.length === 0)) {
    console.log(HELP);
    return 0;
  }

  if (flags.version || flags.v) {
    console.log(readPkgVersion());
    return 0;
  }

  if (cmd === "init") {
    const slug = positional[0];
    if (!slug) {
      console.error("error: `pai-prd init` requires a <slug> argument.");
      console.error("       e.g. pai-prd init feat-user-onboarding");
      return 2;
    }
    const effort = (flags.effort as string) || "standard";
    return initPrd({ slug, effort, cwd: process.cwd() });
  }

  if (cmd === "validate") {
    const path = positional[0];
    if (!path) {
      console.error("error: `pai-prd validate` requires a <path> argument.");
      console.error("       e.g. pai-prd validate ./PRD.md");
      return 2;
    }
    return validatePrd({ path: resolve(process.cwd(), path) });
  }

  console.error(`error: unknown command "${cmd}"`);
  console.error(HELP);
  return 2;
}

main().then((code) => process.exit(code));
