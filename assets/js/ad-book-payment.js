import { AD_BOOK_DEADLINE, AD_BOOK_OPTIONS, adBookItemName } from "./ad-book-options.js";

const form = document.getElementById("ad-book-payment");
const choice = form.elements.ad;
const status = document.getElementById("ad-book-payment-status");
const submit = form.querySelector("button");
const cartLink = document.getElementById("ad-book-cart-link");

for (const ad of AD_BOOK_OPTIONS) {
  choice.add(new Option(`${ad.label} — $${ad.price}`, ad.id));
}

function onlinePaymentOpen() {
  return Date.now() < Date.parse(AD_BOOK_DEADLINE);
}

if (onlinePaymentOpen() && typeof window.Cart?.addLine === "function") {
  submit.disabled = false;
} else {
  status.textContent = onlinePaymentOpen()
    ? "Online payment is unavailable. Reload the page to try again."
    : "Online Ad Book orders are closed.";
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!onlinePaymentOpen()) {
    status.textContent = "Online Ad Book orders are closed.";
    submit.disabled = true;
    return;
  }

  const ad = AD_BOOK_OPTIONS.find((option) => option.id === choice.value);
  if (!ad) return;

  try {
    window.Cart.load();
    window.Cart.addLine({
      attendeeId: "",
      itemType: "addon",
      itemId: ad.id,
      itemName: adBookItemName(ad),
      qty: 1,
      unitPrice: ad.price,
    });
    form.reset();
    status.textContent = `${ad.label} added to your cart.`;
    cartLink.hidden = false;
  } catch {
    status.textContent = "The ad could not be added. Please try again.";
  }
});
