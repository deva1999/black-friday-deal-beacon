// Verdicts and money formatting. One job: turn a deal's numbers into the
// words and figures the page shows, so every card and detail page agrees.
//
// The verdict is the honest signal the brief asks for: is this really a
// deal, or a routine sale dressed up as one? The label comes from the
// deal's verdict field; the evidence line beside it says why, in the
// deal's own words.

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

// "28 Nov 2026, 08:55 UTC" — the check time, in words a shopper reads.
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
