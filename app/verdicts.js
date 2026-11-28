// Deal Beacon's numbers: verdicts, money, and the deal score.
//
// One idea runs through this file — everything the page prints about a
// deal is computed here from the deal's own fields, so a card, a detail
// page and the board header can never disagree with each other.
//
// The verdict is the honest signal: is this really a deal, or a routine
// sale in Black Friday clothes? The label comes from the deal's verdict
// field, and the evidence line next to it says why in the deal's words.
//
// The deal score (0-100) turns that signal into a number a shopper can
// compare. It is built from three parts a shopper can check on the page:
// the size of the cut, the verdict tier, and whether this store is the
// cheapest on the board for the same product. The breakdown is exposed
// alongside the total, so the detail page can show its working.

export const VERDICT_TEXT = new Map([
  ["new-low", ["NEW LOW", "Lowest price tracked"]],
  ["strong", ["STRONG PRICE", "A steep cut, worth buying"]],
  ["routine", ["ROUTINE SALE", "A real cut, but a small one"]],
]);

// Points each verdict tier adds to the deal score.
export const TIER_POINTS = { "new-low": 25, strong: 12, routine: 0 };
// Points for being the cheapest store on the board for the same product.
export const CHEAPEST_POINTS = 8;
// How much of the score the discount itself is worth, per percent off.
export const DISCOUNT_RATE = 0.6;

export function verdictOf(deal) {
  const found = VERDICT_TEXT.get(deal.verdict) ?? VERDICT_TEXT.get("routine");
  return { label: found[0], note: found[1] };
}

// Whole dollars print without cents ("$1,198"); cents stay ("$19.99").
export function usd(amount) {
  const [whole, cents] = amount.toFixed(2).split(".");
  const grouped = Number(whole).toLocaleString("en-US");
  return cents === "00" ? `$${grouped}` : `$${grouped}.${cents}`;
}

// Whole-number percent off, from the two prices the page shows.
export function percentOff(deal) {
  const cut = deal.was - deal.price;
  return Math.round((cut / deal.was) * 100);
}

export function savedAmount(deal) {
  const cut = (deal.was - deal.price) * 100;
  return Math.round(cut) / 100;
}

const MONTH_WORDS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

// "28 Nov 2026, 13:12 UTC" — the check time, in words a shopper reads.
export function checkedLabel(iso) {
  const at = new Date(iso);
  const two = (n) => String(n).padStart(2, "0");
  return [
    at.getUTCDate(),
    MONTH_WORDS[at.getUTCMonth()],
    at.getUTCFullYear() + ",",
    `${two(at.getUTCHours())}:${two(at.getUTCMinutes())}`,
    "UTC",
  ].join(" ");
}

// What the usual price is: a tracked record or the store's list price.
export function wasKindLabel(deal) {
  return deal.wasKind === "tracked"
    ? "lowest price tracked before this sale"
    : "store list price";
}

// True when this deal is the cheapest store on the board for its product.
// Only deals that share a group with another store can earn it.
export function isCheapestInGroup(deal, dealList) {
  if (!deal.group) return false;
  let others = 0;
  for (const other of dealList) {
    if (other.group !== deal.group) continue;
    others += 1;
    if (other.price < deal.price) return false;
  }
  return others > 1;
}

// The score in its parts, so the detail page can show its working:
// the discount part, the verdict-tier part, and the cheapest-store part.
export function scoreBreakdown(deal, dealList) {
  const off = percentOff(deal);
  const discount = Math.round(off * DISCOUNT_RATE);
  const tier = TIER_POINTS[deal.verdict] ?? 0;
  const cheapest = isCheapestInGroup(deal, dealList) ? CHEAPEST_POINTS : 0;
  return { off, discount, tier, cheapest, total: discount + tier + cheapest };
}

export function dealScore(deal, dealList) {
  return scoreBreakdown(deal, dealList).total;
}

// One short line per earned part, for the detail page's score table.
export function explainScore(deal, dealList) {
  const parts = scoreBreakdown(deal, dealList);
  const rows = [
    {
      label: "Discount",
      points: parts.discount,
      detail: `${parts.off}% off, at ${DISCOUNT_RATE} points a percent`,
    },
    {
      label: "Verdict tier",
      points: parts.tier,
      detail: `${verdictOf(deal).label} — ${verdictOf(deal).note.toLowerCase()}`,
    },
  ];
  if (parts.cheapest > 0) {
    rows.push({
      label: "Cheapest store",
      points: parts.cheapest,
      detail: "Cheapest on this board for this product",
    });
  }
  return rows;
}

// The badge's hover text: the score in one short sentence.
export function scoreNote(deal, dealList) {
  const parts = scoreBreakdown(deal, dealList);
  const bits = [`${parts.off}% off`, verdictOf(deal).note.toLowerCase()];
  if (parts.cheapest > 0) bits.push("cheapest store for this product");
  return bits.join(" · ");
}

// Totals for the header strip: how many deals, how much they save together.
export function boardTotals(dealList) {
  const totals = dealList.reduce(
    (acc, deal) => {
      acc.saved += deal.was - deal.price;
      acc.was += deal.was;
      if (deal.verdict === "new-low") acc.newLows += 1;
      return acc;
    },
    { saved: 0, was: 0, newLows: 0 },
  );
  return {
    count: dealList.length,
    stores: new Set(dealList.map((deal) => deal.store)).size,
    newLows: totals.newLows,
    saved: Math.round(totals.saved * 100) / 100,
    was: Math.round(totals.was * 100) / 100,
  };
}

// One summary per store: how many deals it has, and its deepest cut.
// Feeds the per-store chips above the board.
export function storeSummaries(dealList) {
  const byStore = new Map();
  for (const deal of dealList) {
    const entry = byStore.get(deal.store) ?? { store: deal.store, count: 0, bestOff: 0 };
    entry.count += 1;
    entry.bestOff = Math.max(entry.bestOff, percentOff(deal));
    byStore.set(deal.store, entry);
  }
  return [...byStore.values()].sort((a, b) => b.count - a.count || a.store.localeCompare(b.store));
}
