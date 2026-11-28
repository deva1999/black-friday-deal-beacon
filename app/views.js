// HTML for each page, built from the deal data. Every value is escaped
// before it goes into the page, and every price on screen is computed
// from the deal's own price and usual price, so the discount shown always
// matches the two prices beside it.
//
// Each card carries a small glyph of its own — a simple line drawing we
// authored for the category (headphones, a TV, a laptop and so on) — so
// the board reads at a glance without borrowing any store's brand or
// imagery. The deal score and the cheapest-store badge sit beside the
// verdict ribbon, and the detail page lays the price panel next to the
// facts instead of stacking them down an empty page.

import { percentOff, savedAmount, usd, verdictOf, checkedLabel, dealScore, scoreNote, isCheapestInGroup, wasKindLabel } from "./verdicts.js";
import { sameProductElsewhere } from "./filters.js";

const escape = (s) =>
  String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// One-line drawings, authored here, one per category. Stroke only, no
// store marks, no copied art.
export const GLYPHS = {
  Audio: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 15v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="7" rx="1.5"/><rect x="17" y="14" width="4" height="7" rx="1.5"/></svg>',
  TVs: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="4" width="20" height="13" rx="1.5"/><path d="M9 21h6M12 17v4"/></svg>',
  Laptops: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="11" rx="1"/><path d="M2 18h20l-1.5 2.5h-17L2 18z"/></svg>',
  Wearables: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="3"/><path d="M10 7V3.5h4V7M10 21v-3.5h4V21"/></svg>',
  "Smart home": '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11 12 3l9 8"/><path d="M5 10v11h14V10"/><path d="M12 21v-6"/></svg>',
  Gaming: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 8h10a5 5 0 0 1 4.7 6.6l-.8 2.4a2.5 2.5 0 0 1-4.4.6L15 15H9l-1.5 2.6a2.5 2.5 0 0 1-4.4-.6l-.8-2.4A5 5 0 0 1 7 8z"/><path d="M8 11v3M6.5 12.5h3"/><circle cx="15.5" cy="11.5" r=".9"/><circle cx="17.5" cy="13.5" r=".9"/></svg>',
  Kitchen: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11h16v3a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6v-3z"/><path d="M2 11h20M9 8h6M12 8V5"/></svg>',
  Toys: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="12" width="9" height="9" rx="1"/><rect x="12" y="3" width="9" height="9" rx="1"/><path d="M7.5 15.5v2M6.5 16.5h2M16.5 6.5v2M15.5 7.5h2"/></svg>',
  Home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v5"/><path d="M4 11h16v9H4z"/><path d="M4 15h16"/></svg>',
  Phones: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M10.5 5h3M12 18.5v.01"/></svg>',
  Beauty: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2L12 2z"/><path d="M19 16l.9 2.6 2.6.9-2.6.9L19 23l-.9-2.6-2.6-.9 2.6-.9L19 16z"/></svg>',
  Accessories: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8V6a6 6 0 0 1 12 0v2"/><rect x="4" y="8" width="16" height="13" rx="2.5"/><path d="M4 13h16M10 13v8M14 13v8"/></svg>',
};

function glyph(category) {
  const art = GLYPHS[category] ?? GLYPHS.Accessories;
  return `<span class="glyph" title="${escape(category)}">${art}</span>`;
}

function verdictRibbon(deal) {
  const verdict = verdictOf(deal);
  return `<span class="verdict verdict-${deal.verdict}">${verdict.label}</span>`;
}

function scoreBadge(deal, dealList) {
  return `<span class="score" title="${escape(scoreNote(deal, dealList))}">Deal score ${dealScore(deal, dealList)}/100</span>`;
}

function cheapestBadge(deal, dealList) {
  return isCheapestInGroup(deal, dealList)
    ? `<span class="cheapest">Cheapest here</span>`
    : "";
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
  <p class="badges">${verdictRibbon(deal)}${scoreBadge(deal, dealList)}${cheapestBadge(deal, dealList)}</p>
  <p class="checked">Checked ${checkedLabel(deal.checked)} &middot; ${escape(deal.source)}</p>
  <a class="store-link" href="${escape(deal.url)}" target="_blank" rel="noopener">View at ${escape(deal.store)} &rarr;</a>
</article>`;
}

export function dealList(shown, total, dealList) {
  if (shown.length === 0) {
    return `<div class="empty">
  <h2>No deal matches.</h2>
  <p>Try a different search word, or clear a filter. Every deal on this board is a real one we checked on 28 Nov 2026 — nothing here is made up to fill space.</p>
</div>`;
  }
  const cards = shown.map((deal) => dealCard(deal, dealList)).join("\n");
  return `<p class="count">Showing ${shown.length} of ${total} deals, best score first</p>
<div class="grid">${cards}</div>`;
}

function compareTable(deal, dealList) {
  const others = sameProductElsewhere(deal, dealList);
  if (others.length === 0) return "";
  const rows = [deal, ...others]
    .slice()
    .sort((a, b) => a.price - b.price)
    .map(
      (entry) =>
        `<tr${entry.id === deal.id ? ' class="this-row"' : ""}>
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
      <p class="badges">${verdictRibbon(deal)}${scoreBadge(deal, dealList)}${cheapestBadge(deal, dealList)}</p>
      <div class="verdict-box verdict-${deal.verdict}">
        <strong>${verdict.label}</strong> — ${verdict.note}.
        <p>${escape(deal.evidence)}</p>
        <p class="score-why">Deal score ${dealScore(deal, dealList)}/100: ${escape(scoreNote(deal, dealList))}.</p>
      </div>
    </div>
    <div class="detail-side">
      <dl class="facts">
        <div><dt>Store</dt><dd>${escape(deal.store)}</dd></div>
        <div><dt>Category</dt><dd>${escape(deal.category)}</dd></div>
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
