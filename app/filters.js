// Search, filter and sort. Pure functions over the deal list: given the
// board state, return the deals to show, in the order to show them.
//
// State: { q, category, store, minOff, sort } — every field comes from the
// hash route, so a filtered view is a link you can share and screenshot.
//
// Sorts: "discount" (biggest % off first), "saving" (most dollars saved),
// "price" (cheapest first), "new-low" (new lows first, then biggest % off).

export const SORTS = [
  { id: "discount", label: "Biggest discount" },
  { id: "saving", label: "Most dollars saved" },
  { id: "price", label: "Lowest price" },
  { id: "new-low", label: "New lows first" },
];

export const MIN_OFFS = [
  { id: 0, label: "Any discount" },
  { id: 20, label: "20% off or more" },
  { id: 40, label: "40% off or more" },
  { id: 50, label: "50% off or more" },
];

export function emptyState() {
  return { q: "", category: "All", store: "All", minOff: 0, sort: "discount" };
}

// Read the board state out of a hash like "#/?cat=Audio&q=airpods&sort=price".
export function stateFromHash(hash) {
  const state = emptyState();
  const query = hash.split("?")[1];
  if (!query) return state;
  for (const pair of query.split("&")) {
    const [key, raw] = pair.split("=");
    if (raw === undefined) continue;
    const value = decodeURIComponent(raw.replace(/\+/g, " "));
    if (key === "q") state.q = value;
    if (key === "cat") state.category = value;
    if (key === "store") state.store = value;
    if (key === "minoff") state.minOff = Number(value) || 0;
    if (key === "sort") state.sort = value;
  }
  return state;
}

export function stateToHash(state) {
  const parts = [];
  if (state.q) parts.push(`q=${encodeURIComponent(state.q)}`);
  if (state.category !== "All") parts.push(`cat=${encodeURIComponent(state.category)}`);
  if (state.store !== "All") parts.push(`store=${encodeURIComponent(state.store)}`);
  if (state.minOff) parts.push(`minoff=${state.minOff}`);
  if (state.sort !== "discount") parts.push(`sort=${state.sort}`);
  return `#/${parts.length ? "?" + parts.join("&") : ""}`;
}

export function discountOf(deal) {
  return 1 - deal.price / deal.was;
}

export function matches(deal, state) {
  if (state.category !== "All" && deal.category !== state.category) return false;
  if (state.store !== "All" && deal.store !== state.store) return false;
  if (discountOf(deal) * 100 < state.minOff) return false;
  const q = state.q.trim().toLowerCase();
  if (q) {
    const haystack = `${deal.title} ${deal.store} ${deal.category}`.toLowerCase();
    if (!haystack.includes(q)) return false;
  }
  return true;
}

export function applyFilters(dealList, state) {
  const shown = dealList.filter((deal) => matches(deal, state));
  const byDiscount = (a, b) => discountOf(b) - discountOf(a);
  if (state.sort === "saving") {
    shown.sort((a, b) => (b.was - b.price) - (a.was - a.price) || byDiscount(a, b));
  } else if (state.sort === "price") {
    shown.sort((a, b) => a.price - b.price || byDiscount(a, b));
  } else if (state.sort === "new-low") {
    const rank = (deal) => (deal.verdict === "new-low" ? 0 : deal.verdict === "strong" ? 1 : 2);
    shown.sort((a, b) => rank(a) - rank(b) || byDiscount(a, b));
  } else {
    shown.sort(byDiscount);
  }
  return shown;
}

// The same product at another store on this board, for the detail page.
export function sameProductElsewhere(deal, dealList) {
  if (!deal.group) return [];
  return dealList.filter((other) => other.group === deal.group && other.id !== deal.id);
}
