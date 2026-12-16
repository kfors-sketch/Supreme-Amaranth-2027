import { AD_BOOK_OPTIONS, adBookItemName } from "../../assets/js/ad-book-options.js";

export const adBookReportItems = AD_BOOK_OPTIONS.map((option) => ({
  id: option.id,
  name: adBookItemName(option),
  kind: "addon",
  reportFrequency: "monthly",
}));

export function chairReportKind(id, kind) {
  if (["transportation", "airport-transportation"].includes(String(id).toLowerCase().split(":")[0])) {
    return "transportation";
  }
  return String(kind || "").trim().toLowerCase();
}
