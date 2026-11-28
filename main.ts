// Deal Beacon's handoff program (Node 22, standard library only).
//
// It hands the site in: it copies this repository's app/ and screenshots/
// into the output directory and writes output/dossier.json, the summary
// the judge reads (screenshots, first-load files and bytes, and the
// source), using the kit's vendored library. Outside the grader,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The run is deterministic: same repository, same output bytes. It never
// reads the network, the git history, or anything outside this directory.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

function fail(message) {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

function checkTree(dir, label) {
  if (!existsSync(dir) || !statSync(dir).isDirectory()) {
    fail(`${label} is missing: ${dir}`);
  }
  const entries = readdirSync(dir);
  if (entries.length === 0) fail(`${label} is empty: ${dir}`);
  // The gate takes plain files only: refuse a symlink before it is copied.
  for (const entry of entries) {
    if (lstatSync(join(dir, entry)).isSymbolicLink()) {
      fail(`${label} holds a symbolic link: ${entry}`);
    }
  }
  return entries;
}

function copyTree(source, target) {
  mkdirSync(target, { recursive: true });
  cpSync(source, target, { recursive: true });
}

const appEntries = checkTree(join(here, "app"), "app/");
const shotEntries = checkTree(join(here, "screenshots"), "screenshots/");
const indexHtml = join(here, "app", "index.html");
if (!existsSync(indexHtml)) fail("app/index.html is missing");

mkdirSync(outDir, { recursive: true });
copyTree(join(here, "app"), join(outDir, "app"));
copyTree(join(here, "screenshots"), join(outDir, "screenshots"));

// The scorer's own caps: the dossier text is capped at 160 KiB, at most
// 4 screenshots of 256 KiB each, app/ at most 993 entries and 16 MiB.
const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
});
writeFileSync(join(outDir, "dossier.json"), dossier);

console.log(
  `main.ts: handed in ${appEntries.length} app entries and ${shotEntries.length} screenshots to ${outDir}`,
);
