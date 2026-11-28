// The deal finder itself: hash routes, the filter bar, and rendering.
//
// Routes: "#/" is the board — its state lives in the hash query string,
// so a filtered view is a shareable link — and "#/deal/<id>" is one
// deal's page. window.__shotReady is false while a page renders and true
// once it is on screen, so a screenshot script knows when to capture.
//
// The board renders in three layers: the top-deals strip and the
// per-store chips (built from the whole list, never filtered), the filter
// bar, and the grid. Typing in the search box re-renders only the grid,
// so the strip, the chips and the filter bar never flicker; changing a
// select writes the new state into the hash, which re-renders the board.

import { CATEGORIES, deals } from "./deals.js";
import {
  MIN_OFFS, SORTS, VERDICT_FILTERS, applyFilters, stateFromHash, stateToHash,
} from "./filters.js";
import { dealDetail, dealList, missingDeal, topDealsStrip, storeChips } from "./views.js";
import { boardTotals, usd } from "./verdicts.js";

const app = document.getElementById("app");
const totals = boardTotals(deals);
const stores = [...new Set(deals.map((deal) => deal.store))].sort();

for (const [id, value] of [
  ["stat-deals", totals.count],
  ["stat-stores", totals.stores],
  ["stat-newlows", totals.newLows],
  ["stat-saved", usd(totals.saved)],
]) {
  document.getElementById(id).textContent = String(value);
}

function option(value, label, selected) {
  return `<option value="${value}"${selected ? " selected" : ""}>${label}</option>`;
}

function filterBar(state) {
  const categoryOptions = ["All", ...CATEGORIES]
    .map((cat) => option(cat, cat === "All" ? "All categories" : cat, state.category === cat))
    .join("");
  const storeOptions = ["All", ...stores]
    .map((store) => option(store, store === "All" ? "All stores" : store, state.store === store))
    .join("");
  const offOptions = MIN_OFFS.map((entry) =>
    option(entry.id, entry.label, state.minOff === entry.id),
  ).join("");
  const verdictOptions = VERDICT_FILTERS.map((entry) =>
    option(entry.id, entry.label, state.verdict === entry.id),
  ).join("");
  const sortOptions = SORTS.map((entry) =>
    option(entry.id, entry.label, state.sort === entry.id),
  ).join("");
  return `<section class="filters" aria-label="Search and filter deals">
  <label class="search-label">Search
    <input id="search" type="search" placeholder="Try &quot;airpods&quot; or &quot;tv&quot;" value="${state.q.replace(/"/g, "&quot;")}">
  </label>
  <label>Category <select id="category">${categoryOptions}</select></label>
  <label>Store <select id="store">${storeOptions}</select></label>
  <label>Discount <select id="minoff">${offOptions}</select></label>
  <label>Verdict <select id="verdict">${verdictOptions}</select></label>
  <label>Sort by <select id="sort">${sortOptions}</select></label>
</section>`;
}

function readStateFromBar(state) {
  const next = { ...state };
  next.q = document.getElementById("search").value;
  next.category = document.getElementById("category").value;
  next.store = document.getElementById("store").value;
  next.minOff = Number(document.getElementById("minoff").value);
  next.verdict = document.getElementById("verdict").value;
  next.sort = document.getElementById("sort").value;
  return next;
}

function refreshGrid(state) {
  const list = applyFilters(deals, state);
  for (const old of app.querySelectorAll(".count, .grid, .empty")) old.remove();
  app.insertAdjacentHTML("beforeend", dealList(list, deals.length, deals, state.sort));
}

function renderBoard(state) {
  const shown = applyFilters(deals, state);
  app.innerHTML =
    topDealsStrip(deals) + storeChips(deals) + filterBar(state) +
    dealList(shown, deals.length, deals, state.sort);
  document.getElementById("search").addEventListener("input", () => {
    const next = readStateFromBar(state);
    history.replaceState(null, "", stateToHash(next));
    refreshGrid(next);
  });
  for (const id of ["category", "store", "minoff", "verdict", "sort"]) {
    document.getElementById(id).addEventListener("change", () => {
      location.hash = stateToHash(readStateFromBar(state));
    });
  }
}

function render() {
  window.__shotReady = false;
  const match = location.hash.match(/^#\/deal\/([^/?]+)/);
  if (match) {
    const found = deals.find((deal) => deal.id === decodeURIComponent(match[1]));
    document.title = `${found ? found.title : "Not found"} | Deal Beacon`;
    app.innerHTML = found ? dealDetail(found, deals) : missingDeal();
  } else {
    document.title = "Deal Beacon — Real Black Friday deals, checked 28 Nov 2026";
    renderBoard(stateFromHash(location.hash));
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

window.addEventListener("hashchange", render);
render();
