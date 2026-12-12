const form = document.querySelector("#ad-book-form");
const printFields = document.querySelectorAll("#print-copy [data-field]");
const status = document.querySelector("#ad-book-status");

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const values = new FormData(form);

  for (const field of printFields) {
    field.textContent = values.get(field.dataset.field).trim();
  }

  const total = values.get("totalPaid");
  if (total) {
    document.querySelector('[data-field="totalPaid"]').textContent =
      Number(total).toLocaleString("en-US", { style: "currency", currency: "USD" });
  }

  window.print();
  status.textContent = "Once you’ve printed or saved a copy, select Finish and return to registration.";
});

form.querySelector('button[type="submit"]').disabled = false;
