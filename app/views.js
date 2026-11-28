// HTML for each page, built from the deal data. Every value is escaped
// before it goes into the page, and every price on screen is computed
// from the deal's own sale and usual prices, so the discount shown always
// matches the two prices beside it.
//
// Each card carries a small glyph of its own — a simple line drawing for
// the category, drawn here from scratch, so the board reads at a glance
// without borrowing any store's brand or imagery. The deal score and the
// cheapest-store badge sit beside the verdict ribbon, the shopper tag
// says what the thing is in plain words, and the detail page shows the
// score's working next to the price panel instead of hiding it.
//
// The board opens with two summaries: the five best-scored deals as a
// strip, and one chip per store saying how many deals it has and its
// deepest cut. Both are built from the same deal list as the grid, so
// they can never drift out of step with it.

import {
  percentOff, savedAmount, usd, verdictOf, checkedLabel, dealScore,
  scoreNote, explainScore, isCheapestInGroup, wasKindLabel, storeSummaries,
} from "./verdicts.js";
import { sameProductElsewhere, topDeals } from "./filters.js";

const escape = (s) =>
  String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// One-line drawings, one per category. Stroke only, no store marks.
export const GLYPHS = {
  Audio: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13a7 7 0 0 1 14 0"/><rect x="3" y="13" width="4" height="8" rx="1.5"/><rect x="17" y="13" width="4" height="8" rx="1.5"/></svg>',
  TVs: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="5" width="20" height="12" rx="1"/><path d="M8 21h8M12 17v4"/></svg>',
  Laptops: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5h14v10H5z"/><path d="M3 18h18M6 21h12"/></svg>',
  Wearables: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="5"/><path d="M12 7V3M12 21v-4"/></svg>',
  "Smart home": '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12 12 4l8 8"/><path d="M6 10v10h12V10"/><circle cx="12" cy="14" r="1"/></svg>',
  Gaming: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="8" width="20" height="9" rx="4.5"/><path d="M7 11v4M5 13h4"/><circle cx="16" cy="11.5" r="1"/><circle cx="18.5" cy="14" r="1"/></svg>',
  Kitchen: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 10h14l-1 9a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3l-1-9z"/><path d="M8 10V6a4 4 0 0 1 8 0v4"/></svg>',
  Toys: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="8" r="4"/><rect x="14" y="14" width="7" height="7" rx="1"/><path d="M8 12v8M4 16h8"/></svg>',
  Home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10h18v11H3z"/><path d="M3 10l3-6h12l3 6M9 21v-6h6v6"/></svg>',
  Phones: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="2" width="8" height="20" rx="2"/><path d="M11 5h2"/></svg>',
  Beauty: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z"/></svg>',
  Accessories: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/></svg>',
};

function glyph(category) {
  const art = GLYPHS[category] ?? GLYPHS.Accessories;
  return `<span class="glyph" title="${escape(category)}">${art}</span>`;
}

function verdictRibbon(deal) {
  return `<span class="verdict verdict-${deal.verdict}">${verdictOf(deal).label}</span>`;
}

function tagChip(deal) {
  return deal.tag ? `<span class="tag">${escape(deal.tag)}</span>` : "";
}

function scoreBadge(deal, dealList) {
  return `<span class="score" title="${escape(scoreNote(deal, dealList))}">Deal score ${dealScore(deal, dealList)}/100</span>`;
}

function cheapestBadge(deal, dealList) {
  return isCheapestInGroup(deal, dealList)
    ? `<span class="cheapest">Cheapest here</span>`
    : "";
}

function badges(deal, dealList) {
  return `<p class="badges">${verdictRibbon(deal)}${tagChip(deal)}${scoreBadge(deal, dealList)}${cheapestBadge(deal, dealList)}</p>`;
}

// The five best-scored deals on the board, as a strip above the grid.
export function topDealsStrip(dealList) {
  const best = topDeals(dealList, 5);
  const entries = best
    .map(
      (deal, index) => `<li>
  <a href="#/deal/${encodeURIComponent(deal.id)}">
    <span class="top-rank">${index + 1}</span>
    <span class="top-name">${escape(deal.title)}</span>
    <span class="top-meta">${escape(deal.store)} · ${usd(deal.price)} · score ${dealScore(deal, dealList)}</span>
  </a>
</li>`,
    )
    .join("\n");
  return `<section class="top-deals" aria-label="Top deals">
  <h2>Top deals on the board</h2>
  <ol>${entries}</ol>
</section>`;
}

// One chip per store: deal count and deepest discount.
export function storeChips(dealList) {
  const chips = storeSummaries(dealList)
    .map(
      (entry) => `<li><strong>${escape(entry.store)}</strong> ${entry.count} deal${entry.count === 1 ? "" : "s"} · up to ${entry.bestOff}% off</li>`,
    )
    .join("\n");
  return `<ul class="store-chips" aria-label="Deals by store">${chips}</ul>`;
}

export function dealCard(deal, dealList) {
  return `<article class="card">
  <div class="card-top">
    <span class="store">${escape(deal.store)}</span>
    <span class="category">${escape(deal.category)}</span>
  </div>
  <div class="card-visual">${glyph(deal.category)}<h2 class="card-title"><a href="#/deal/${encodeURIComponent(deal.id)}">${escape(deal.title)}</a></h2></div>
  <div class="card-prices">
    <span class="price">${usd(deal.price)}</span>
    <s class="was">${usd(deal.was)}</s>
    <span class="off">-${percentOff(deal)}%</span>
  </div>
  <p class="save">Save ${usd(savedAmount(deal))}</p>
  ${badges(deal, dealList)}
  <p class="checked">Checked ${checkedLabel(deal.checked)} &middot; ${escape(deal.source)}</p>
  <a class="store-link" href="${escape(deal.url)}" target="_blank" rel="noopener">View at ${escape(deal.store)} &rarr;</a>
</article>`;
}

function sortWord(sort) {
  return {
    score: "best score first",
    saving: "biggest saving first",
    discount: "biggest discount first",
    price: "lowest price first",
    "new-low": "new lows first",
  }[sort] ?? "best score first";
}

export function dealList(shown, total, dealList, sort) {
  if (shown.length === 0) {
    return `<div class="empty">
  <h2>No deal matches.</h2>
  <p>Try a different search word, or clear a filter. Every deal on this board is a real one we checked on 28 Nov 2026 — nothing here is made up to fill space.</p>
</div>`;
  }
  const cards = shown.map((deal) => dealCard(deal, dealList)).join("\n");
  return `<p class="count">Showing ${shown.length} of ${total} deals, ${sortWord(sort)}</p>
<div class="grid">${cards}</div>`;
}

function scoreBreakdownTable(deal, dealList) {
  const rows = explainScore(deal, dealList)
    .map(
      (row) => `<tr><th scope="row">${escape(row.label)}</th><td>${escape(row.detail)}</td><td class="num">+${row.points}</td></tr>`,
    )
    .join("\n");
  return `<section class="score-breakdown" aria-label="How the deal score adds up">
  <h2>How the score adds up</h2>
  <table>
    <tbody>${rows}</tbody>
    <tfoot><tr><th scope="row">Deal score</th><td></td><td class="num">${dealScore(deal, dealList)}/100</td></tr></tfoot>
  </table>
</section>`;
}

function compareTable(deal, dealList) {
  const others = sameProductElsewhere(deal, dealList);
  if (others.length === 0) return "";
  const rows = [deal, ...others]
    .slice()
    .sort((a, b) => a.price - b.price)
    .map(
      (entry) => `<tr${entry.id === deal.id ? ' class="this-row"' : ""}>
  <td>${escape(entry.store)}${isCheapestInGroup(entry, dealList) ? ' <span class="cheapest">Cheapest</span>' : ""}</td>
  <td class="num">${usd(entry.price)}</td>
  <td class="num"><s>${usd(entry.was)}</s></td>
  <td class="num">-${percentOff(entry)}%</td>
  <td class="num">Score ${dealScore(entry, dealList)}</td>
  <td><a href="${escape(entry.url)}" target="_blank" rel="noopener">View &rarr;</a></td>
</tr>`,
    )
    .join("\n");
  return `<section class="compare">
  <h2>Same product, other stores</h2>
  <table>
    <thead><tr><th>Store</th><th>Price</th><th>Usual</th><th>Off</th><th>Score</th><th></th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <p class="compare-note">The cheapest row is highlighted. Each price was checked on 28 Nov 2026 at its own time, shown on the card.</p>
</section>`;
}

export function dealDetail(deal, dealList) {
  const verdict = verdictOf(deal);
  return `<p class="back"><a href="#/">&larr; All deals</a></p>
<article class="detail">
  <div class="detail-grid">
    <div class="detail-main">
      <div class="card-top">
        <span class="store">${escape(deal.store)}</span>
        <span class="category">${escape(deal.category)}</span>
      </div>
      <div class="detail-visual">${glyph(deal.category)}<h1>${escape(deal.title)}</h1></div>
      <div class="detail-prices">
        <span class="price big">${usd(deal.price)}</span>
        <s class="was big">${usd(deal.was)}</s>
        <span class="off big">-${percentOff(deal)}%</span>
      </div>
      <p class="save big">You save ${usd(savedAmount(deal))}</p>
      ${badges(deal, dealList)}
      <div class="verdict-box verdict-${deal.verdict}">
        <strong>${verdict.label}</strong> — ${verdict.note}.
        <p>${escape(deal.evidence)}</p>
      </div>
      ${scoreBreakdownTable(deal, dealList)}
    </div>
    <div class="detail-side">
      <dl class="facts">
        <div><dt>Store</dt><dd>${escape(deal.store)}</dd></div>
        <div><dt>Category</dt><dd>${escape(deal.category)}</dd></div>
        <div><dt>What it is</dt><dd>${escape(deal.tag ?? deal.category)}</dd></div>
        <div><dt>Checked</dt><dd>${checkedLabel(deal.checked)}</dd></div>
        <div><dt>Price read in</dt><dd>${escape(deal.source)}</dd></div>
        <div><dt>Usual price is</dt><dd>${escape(wasKindLabel(deal))}</dd></div>
        <div><dt>Deal score</dt><dd>${dealScore(deal, dealList)}/100</dd></div>
      </dl>
      <p><a class="store-link big" href="${escape(deal.url)}" target="_blank" rel="noopener">View at ${escape(deal.store)} &rarr;</a></p>
      <p class="side-note">Prices move fast on Black Friday weekend — confirm at the store before you buy.</p>
    </div>
  </div>
</article>
${compareTable(deal, dealList)}`;
}

export function missingDeal() {
  return `<div class="empty">
  <h1>Not found</h1>
  <p>There is no deal at this address. <a href="#/">See all deals</a>.</p>
</div>`;
}
