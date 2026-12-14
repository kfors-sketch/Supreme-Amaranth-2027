export const AD_BOOK_DEADLINE = "2027-05-16T00:00:00-04:00";

export const AD_BOOK_OPTIONS = [
  { id: "ad-book-full-page", label: "Full-page ad", price: 95 },
  { id: "ad-book-half-page", label: "Half-page ad", price: 50 },
  { id: "ad-book-quarter-page", label: "Quarter-page ad", price: 25 },
  { id: "ad-book-business-card", label: "Business card", price: 20 },
  { id: "ad-book-well-wishers", label: "Well-Wishers ad", price: 3 },
];

export function adBookItemName(option) {
  return `Ad Book — ${option.label}`;
}
