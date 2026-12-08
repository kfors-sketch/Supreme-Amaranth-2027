const endpoint = "/api/router?action=ritualistic_application";
const applicationType = document.getElementById("application-type");
const modeMessage = document.getElementById("application-mode");
const forms = Array.from(document.querySelectorAll("form[data-kind]"));
const memberFields = ["name", "court", "address", "city", "state", "postal", "homePhone", "cellPhone", "email"];
let live;

function showForm() {
  for (const form of forms) form.hidden = form.dataset.kind !== applicationType.value;
  if (live) {
    modeMessage.textContent = live[applicationType.value]
      ? "Submit this form directly to the competition chair."
      : "Test mode. Use fictitious details and example.com email addresses. No email will be sent.";
  }
}
applicationType.addEventListener("change", showForm);
fetch(endpoint, { cache: "no-store" })
  .then(async (response) => {
    if (!response.ok) throw new Error("Application status unavailable");
    live = (await response.json()).live;
    if (!live) throw new Error("Application status unavailable");
    for (const form of forms) form.querySelector("button").disabled = false;
    showForm();
  })
  .catch(() => { modeMessage.textContent = "Applications are temporarily unavailable. Please refresh to try again."; });

for (const form of forms) {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const kind = form.dataset.kind;
    const status = form.querySelector("[role=status]");
    const button = form.querySelector("button");
    const data = new FormData(form);
    const positions = kind === "team" ? [1, 2, 3, 4] : [0];
    const members = positions.map((position) => Object.fromEntries(
      memberFields.map((key) => [key, String(data.get(`${position}-${key}`) || "").trim()])
    ));
    const missing = members.findIndex((member) => !member.homePhone && !member.cellPhone);
    if (missing !== -1) {
      status.textContent = kind === "team" ? `Enter a phone number for team member ${missing + 1}.` : "Enter at least one phone number.";
      return;
    }
    button.disabled = true;
    status.textContent = "Submitting…";
    try {
      const response = await fetch(endpoint, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, members, lecture: data.get("lecture"), confirmed: data.has("confirmed") }),
      });
      const result = await response.json();
      if (!response.ok) {
        status.textContent = result.error === "test-email-required"
          ? "Use an example.com email address for each entrant while testing."
          : "Your application could not be submitted. Your answers are still here. Please try again.";
        return;
      }
      location.assign(`/banquet.html?competition=${result.test ? "test" : "submitted"}#registration-and-more`);
    } catch {
      status.textContent = "Your application could not be submitted. Your answers are still here. Please try again.";
    } finally {
      button.disabled = false;
    }
  });
}
