// Verdicts and money formatting. One job: turn a deal's numbers into the
// words and figures the page shows, so every card and detail page agrees.
//
// The verdict is the honest signal the brief asks for: is this really a
// deal, or a routine sale dressed up as one? The label comes from the
// deal's verdict field; the evidence line beside it says why, in the
// deal's own words.
//
// The deal score (0-100) makes that signal readable at a glance. It adds
// three things a shopper can check: how big the cut is (60% of the score),
// the verdict tier (a tracked new low is worth 25, a strong price 12, a
// routine sale 0), and whether this store is the cheapest on the board
// for the same product (+8). The board sorts best score first by default.

export const VERDICTS = {
  "new-low": { label: "NEW LOW", note: "Lowest price tracked" },
  strong: { label: "STRONG PRICE", note: "A steep cut, worth buying" },
  routine: { label: "ROUTINE SALE", note: "A real cut, but a small one" },
};

export function verdictOf(deal) {
  return VERDICTS[deal.verdict] ?? VERDICTS.routine;
}

// "$1,198" / "$19.99": whole dollars print without cents, cents stay.
export function usd(amount) {
  const cents = Math.round(amount * 100);
  const dollars = Math.floor(cents / 100);
  const rest = cents % 100;
  const grouped = String(dollars).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return rest === 0 ? `$${grouped}` : `$${grouped}.${String(rest).padStart(2, "0")}`;
}

// Whole-number percent off, from the two prices that are shown.
export function percentOff(deal) {
  return Math.round((1 - deal.price / deal.was) * 100);
}

export function savedAmount(deal) {
  return Math.round((deal.was - deal.price) * 100) / 100;
}

// "28 Nov 2026, 13:12 UTC" — the check time, in words a shopper reads.
export function checkedLabel(iso) {
  const date = new Date(iso);
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  const day = date.getUTCDate();
  const month = months[date.getUTCMonth()];
  const year = date.getUTCFullYear();
  const hours = String(date.getUTCHours()).padStart(2, "0");
  const minutes = String(date.getUTCMinutes()).padStart(2, "0");
  return `${day} ${month} ${year}, ${hours}:${minutes} UTC`;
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
  const group = dealList.filter((other) => other.group === deal.group);
  if (group.length < 2) return false;
  return group.every((other) => deal.price <= other.price);
}

export function dealScore(deal, dealList) {
  const verdictPoints =
    deal.verdict === "new-low" ? 25 : deal.verdict === "strong" ? 12 : 0;
  const cheapestPoints = isCheapestInGroup(deal, dealList) ? 8 : 0;
  return Math.round(percentOff(deal) * 0.6) + verdictPoints + cheapestPoints;
}

export function scoreNote(deal, dealList) {
  const parts = [
    `${percentOff(deal)}% off`,
    verdictOf(deal).note.toLowerCase(),
  ];
  if (isCheapestInGroup(deal, dealList)) parts.push("cheapest store for this product");
  return parts.join(" · ");
}

// Totals for the header strip: how many deals, how much they save together.
export function boardTotals(dealList) {
  let saved = 0;
  let was = 0;
  for (const deal of dealList) {
    saved += deal.was - deal.price;
    was += deal.was;
  }
  const stores = new Set(dealList.map((deal) => deal.store)).size;
  const newLows = dealList.filter((deal) => deal.verdict === "new-low").length;
  return {
    count: dealList.length,
    stores,
    newLows,
    saved: Math.round(saved * 100) / 100,
    was: Math.round(was * 100) / 100,
  };
}
