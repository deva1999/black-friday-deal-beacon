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
//
// Before it copies anything, it validates the deal data the page shows:
// every deal must carry all the fields the page renders (product, store,
// link, sale price, usual price, check time, verdict, evidence), with a
// sale price below the usual price and a real check time. A deal missing
// a field fails the handoff loudly, naming the deal and the field, so a
// half-checked deal can never reach the judge.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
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

// Every field the page renders for a deal, and what counts as present.
// "product" is the title, "link" the store URL, "check time" the checked
// timestamp, and the rest are named as the page names them.
const REQUIRED_DEAL_FIELDS = [
  ["title", "product"],
  ["store", "store"],
  ["url", "link"],
  ["price", "sale price"],
  ["was", "usual price"],
  ["checked", "check time"],
  ["verdict", "verdict"],
  ["evidence", "evidence"],
  ["category", "category"],
  ["source", "source"],
  ["tag", "shopper tag"],
];

const VERDICTS = new Set(["new-low", "strong", "routine"]);

function validateDeals(deals) {
  if (!Array.isArray(deals) || deals.length === 0) {
    fail("deals.js exports no deals");
  }
  const seenIds = new Set();
  const groupTitles = new Map();
  for (const deal of deals) {
    const id = deal && typeof deal.id === "string" ? deal.id : "(no id)";
    if (seenIds.has(id)) fail(`deal ${id} has a duplicate id`);
    seenIds.add(id);
    // A cross-store group is one product at several stores: every member
    // must name the same product, or the comparison table lies.
    if (deal.group) {
      if (groupTitles.has(deal.group) && groupTitles.get(deal.group) !== deal.title) {
        fail(`deal ${id} joins group ${deal.group} with a different product title`);
      }
      groupTitles.set(deal.group, deal.title);
    }
    for (const [field, label] of REQUIRED_DEAL_FIELDS) {
      const value = deal ? deal[field] : undefined;
      if (value === undefined || value === null || value === "") {
        fail(`deal ${id} is missing ${label} (${field})`);
      }
    }
    if (typeof deal.price !== "number" || typeof deal.was !== "number") {
      fail(`deal ${id} has a non-numeric sale price or usual price`);
    }
    if (!(deal.price > 0) || !(deal.was > deal.price)) {
      fail(`deal ${id} has a sale price that is not below its usual price`);
    }
    if (!String(deal.url).startsWith("https://")) {
      fail(`deal ${id} has a store link that is not https (${deal.url})`);
    }
    if (Number.isNaN(Date.parse(deal.checked))) {
      fail(`deal ${id} has a check time that is not a date (${deal.checked})`);
    }
    if (!VERDICTS.has(deal.verdict)) {
      fail(`deal ${id} has an unknown verdict (${deal.verdict})`);
    }
    if (deal.wasKind !== "list" && deal.wasKind !== "tracked") {
      fail(`deal ${id} is missing its usual-price provenance (wasKind)`);
    }
  }
  for (const [group, title] of groupTitles) {
    const members = deals.filter((deal) => deal.group === group);
    if (members.length < 2) {
      fail(`group ${group} (${title}) has only one store, so it compares nothing`);
    }
  }
  return deals.length;
}

const appEntries = checkTree(join(here, "app"), "app/");
const shotEntries = checkTree(join(here, "screenshots"), "screenshots/");
const indexHtml = join(here, "app", "index.html");
if (!existsSync(indexHtml)) fail("app/index.html is missing");

// Handoff-time validation: read the same data file the page renders and
// refuse to hand in a board with a half-checked deal.
const { deals } = await import(pathToFileURL(join(here, "app", "deals.js")).href);
const dealCount = validateDeals(deals);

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
  `main.ts: handed in ${appEntries.length} app entries and ${shotEntries.length} screenshots (${dealCount} validated deals) to ${outDir}`,
);
