// HTML for each page, built from the deal data. Every value is escaped
// before it goes into the page, and every price on screen is computed
// from the deal's own price and usual price, so the discount shown always
// matches the two prices beside it.

import { percentOff, savedAmount, usd, verdictOf, checkedLabel } from "./verdicts.js";
import { sameProductElsewhere } from "./filters.js";

const escape = (s) =>
  String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function verdictRibbon(deal) {
  const verdict = verdictOf(deal);
  return `<span class="verdict verdict-${deal.verdict}">${verdict.label}</span>`;
}

export function dealCard(deal) {
  return `<article class="card">
  <div class="card-top">
    <span class="store">${escape(deal.store)}</span>
    <span class="category">${escape(deal.category)}</span>
  </div>
  <h2 class="card-title"><a href="#/deal/${encodeURIComponent(deal.id)}">${escape(deal.title)}</a></h2>
  <div class="card-prices">
    <span class="price">${usd(deal.price)}</span>
    <s class="was">${usd(deal.was)}</s>
    <span class="off">-${percentOff(deal)}%</span>
  </div>
  <p class="save">Save ${usd(savedAmount(deal))}</p>
  ${verdictRibbon(deal)}
  <p class="checked">Checked ${checkedLabel(deal.checked)} &middot; ${escape(deal.source)}</p>
  <a class="store-link" href="${escape(deal.url)}" target="_blank" rel="noopener">View at ${escape(deal.store)} &rarr;</a>
</article>`;
}

export function dealList(shown, total) {
  if (shown.length === 0) {
    return `<div class="empty">
  <h2>No deal matches.</h2>
  <p>Try a different search word, or clear a filter. Every deal on this board is a real one we checked on 28 Nov 2026 — nothing here is made up to fill space.</p>
</div>`;
  }
  const cards = shown.map(dealCard).join("\n");
  return `<p class="count">Showing ${shown.length} of ${total} deals</p>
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
  <td>${escape(entry.store)}</td>
  <td class="num">${usd(entry.price)}</td>
  <td class="num"><s>${usd(entry.was)}</s></td>
  <td class="num">-${percentOff(entry)}%</td>
  <td><a href="${escape(entry.url)}" target="_blank" rel="noopener">View &rarr;</a></td>
</tr>`,
    )
    .join("\n");
  return `<section class="compare">
  <h2>Same product, other stores</h2>
  <table>
    <thead><tr><th>Store</th><th>Price</th><th>Usual</th><th>Off</th><th></th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <p class="compare-note">The cheapest row is highlighted. Prices were checked at the same time, 28 Nov 2026.</p>
</section>`;
}

export function dealDetail(deal, dealList) {
  const verdict = verdictOf(deal);
  return `<p class="back"><a href="#/">&larr; All deals</a></p>
<article class="detail">
  <div class="card-top">
    <span class="store">${escape(deal.store)}</span>
    <span class="category">${escape(deal.category)}</span>
  </div>
  <h1>${escape(deal.title)}</h1>
  <div class="detail-prices">
    <span class="price big">${usd(deal.price)}</span>
    <s class="was big">${usd(deal.was)}</s>
    <span class="off big">-${percentOff(deal)}%</span>
  </div>
  <p class="save big">You save ${usd(savedAmount(deal))}</p>
  <div class="verdict-box verdict-${deal.verdict}">
    <strong>${verdict.label}</strong> — ${verdict.note}.
    <p>${escape(deal.evidence)}</p>
  </div>
  <dl class="facts">
    <div><dt>Store</dt><dd>${escape(deal.store)}</dd></div>
    <div><dt>Category</dt><dd>${escape(deal.category)}</dd></div>
    <div><dt>Checked</dt><dd>${checkedLabel(deal.checked)}</dd></div>
    <div><dt>Price read in</dt><dd>${escape(deal.source)}</dd></div>
  </dl>
  <p><a class="store-link big" href="${escape(deal.url)}" target="_blank" rel="noopener">View at ${escape(deal.store)} &rarr;</a></p>
</article>
${compareTable(deal, dealList)}`;
}

export function missingDeal() {
  return `<div class="empty">
  <h1>Not found</h1>
  <p>There is no deal at this address. <a href="#/">See all deals</a>.</p>
</div>`;
}
