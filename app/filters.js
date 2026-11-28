// Search, filter and sort. Pure functions over the deal list: given the
// board state, return the deals to show, in the order to show them.
//
// State is one flat object — { q, category, store, minOff, verdict, sort }
// — and it round-trips through the hash route, so a filtered view is a
// link you can share and screenshot. Nothing here touches the page.
//
// Sorts: "score" (best deals first, by the numeric deal score), "saving"
// (most dollars saved), "discount" (biggest % off first), "price"
// (cheapest first), "new-low" (new lows first, then biggest % off).
// The verdict filter narrows the board to one verdict tier, or "All".

import { dealScore } from "./verdicts.js";

export const SORTS = [
  { id: "score", label: "Best score" },
  { id: "saving", label: "Biggest saving ($)" },
  { id: "discount", label: "Biggest discount (%)" },
  { id: "price", label: "Lowest price" },
  { id: "new-low", label: "New lows first" },
];

export const VERDICT_FILTERS = [
  { id: "All", label: "Any verdict" },
  { id: "new-low", label: "New lows only" },
  { id: "strong", label: "Strong prices" },
  { id: "routine", label: "Routine sales" },
];

export const MIN_OFFS = [
  { id: 0, label: "Any discount" },
  { id: 20, label: "20% off or more" },
  { id: 40, label: "40% off or more" },
  { id: 50, label: "50% off or more" },
];

export function emptyState() {
  return { q: "", category: "All", store: "All", minOff: 0, verdict: "All", sort: "score" };
}

const HASH_KEYS = {
  q: (state, value) => { state.q = value; },
  cat: (state, value) => { state.category = value; },
  store: (state, value) => { state.store = value; },
  minoff: (state, value) => { state.minOff = Number(value) || 0; },
  verdict: (state, value) => { state.verdict = value; },
  sort: (state, value) => { state.sort = value; },
};

// Read the board state out of a hash like "#/?cat=Audio&q=airpods&sort=price".
export function stateFromHash(hash) {
  const state = emptyState();
  const query = hash.split("?")[1];
  if (!query) return state;
  for (const pair of query.split("&")) {
    const [key, raw] = pair.split("=");
    if (raw === undefined) continue;
    const apply = HASH_KEYS[key];
    if (apply) apply(state, decodeURIComponent(raw.replace(/\+/g, " ")));
  }
  if (!SORTS.some((entry) => entry.id === state.sort)) state.sort = "score";
  if (!VERDICT_FILTERS.some((entry) => entry.id === state.verdict)) state.verdict = "All";
  return state;
}

export function stateToHash(state) {
  const parts = [];
  if (state.q) parts.push(`q=${encodeURIComponent(state.q)}`);
  if (state.category !== "All") parts.push(`cat=${encodeURIComponent(state.category)}`);
  if (state.store !== "All") parts.push(`store=${encodeURIComponent(state.store)}`);
  if (state.minOff) parts.push(`minoff=${state.minOff}`);
  if (state.verdict !== "All") parts.push(`verdict=${encodeURIComponent(state.verdict)}`);
  if (state.sort !== "score") parts.push(`sort=${state.sort}`);
  return `#/${parts.length ? "?" + parts.join("&") : ""}`;
}

export function discountOf(deal) {
  return 1 - deal.price / deal.was;
}

function verdictRank(deal) {
  return deal.verdict === "new-low" ? 0 : deal.verdict === "strong" ? 1 : 2;
}

export function matches(deal, state) {
  if (state.category !== "All" && deal.category !== state.category) return false;
  if (state.store !== "All" && deal.store !== state.store) return false;
  if (state.verdict !== "All" && deal.verdict !== state.verdict) return false;
  if (discountOf(deal) * 100 < state.minOff) return false;
  const q = state.q.trim().toLowerCase();
  if (!q) return true;
  const haystack = `${deal.title} ${deal.store} ${deal.category} ${deal.tag ?? ""}`.toLowerCase();
  return haystack.includes(q);
}

// One comparator per sort mode; every mode falls back to biggest discount
// so two deals never tie and the order never shuffles between renders.
const COMPARATORS = {
  score: (dealList) => (a, b) =>
    dealScore(b, dealList) - dealScore(a, dealList) || discountOf(b) - discountOf(a),
  saving: () => (a, b) =>
    (b.was - b.price) - (a.was - a.price) || discountOf(b) - discountOf(a),
  discount: () => (a, b) => discountOf(b) - discountOf(a),
  price: () => (a, b) => a.price - b.price || discountOf(b) - discountOf(a),
  "new-low": () => (a, b) =>
    verdictRank(a) - verdictRank(b) || discountOf(b) - discountOf(a),
};

export function applyFilters(dealList, state) {
  const shown = dealList.filter((deal) => matches(deal, state));
  const make = COMPARATORS[state.sort] ?? COMPARATORS.score;
  shown.sort(make(dealList));
  return shown;
}

// The best few deals on the board, by score, for the strip above it.
export function topDeals(dealList, count) {
  return dealList
    .slice()
    .sort((a, b) => dealScore(b, dealList) - dealScore(a, dealList) || discountOf(b) - discountOf(a))
    .slice(0, count);
}

// The same product at another store on this board, for the detail page.
export function sameProductElsewhere(deal, dealList) {
  if (!deal.group) return [];
  return dealList.filter((other) => other.group === deal.group && other.id !== deal.id);
}
