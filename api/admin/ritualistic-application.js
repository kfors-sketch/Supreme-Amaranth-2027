import { kv, REQ_OK, REQ_ERR, RESEND_FROM, resend } from "./core.js";
import { enforcePublicFormRateLimit, hasBotTrap, text, validEmail } from "./public-form-security.js";

const lectures = {
  charity: "Charity’s Initiation Lecture (page 90), including floorwork and holding the banner",
  royalMatron: "Royal Matron’s Initiation Lecture at the Altar (page 84) and final charge (page 105)",
  associatePatron: "Associate Patron’s Initiation Lecture (page 101)",
};
const fields = {
  name: "Name", court: "Court name, number, and jurisdiction", address: "Address",
  city: "City", state: "State / province", postal: "ZIP / postal code",
  homePhone: "Home phone", cellPhone: "Cell phone", email: "Email",
};

function recipient(kind) {
  const configured = kind === "team" ? process.env.RITUALISTIC_TEAM_TO : process.env.RITUALISTIC_INDIVIDUAL_TO;
  const email = validEmail(configured);
  return email && !/@(?:example\.(?:com|org|net)|[^@]+\.invalid)$/i.test(email) ? email : "";
}

function validate(body) {
  if (!body || typeof body !== "object" || JSON.stringify(body).length > 16_384) return null;
  const { kind, members, confirmed, lecture } = body;
  if (!["individual", "team"].includes(kind) || confirmed !== true ||
      !Array.isArray(members) || members.length !== (kind === "team" ? 4 : 1) ||
      (kind === "individual" && !Object.hasOwn(lectures, lecture))) return null;

  const people = members.map((member) => Object.fromEntries(
    Object.keys(fields).map((key) => [key, key === "email" ? validEmail(member?.[key]) : text(member?.[key], 200)])
  ));
  if (people.some((m) => Object.values(m).includes(null) ||
      ["name", "court", "address", "city", "state", "postal", "email"].some((key) => !m[key]) ||
      (!m.homePhone && !m.cellPhone))) return null;
  return { kind, people, lecture: kind === "individual" ? lectures[lecture] : "" };
}

export async function handleRitualisticApplication(req, res, { action, body, requestId }) {
  if (action !== "ritualistic_application") return false;
  if (req.method === "GET") {
    res.setHeader("Cache-Control", "no-store");
    return REQ_OK(res, { requestId, live: { individual: !!recipient("individual"), team: !!recipient("team") } });
  }
  if (req.method !== "POST") return REQ_ERR(res, 405, "method-not-allowed", { requestId });

  const application = validate(body);
  if (!application || hasBotTrap(body)) return REQ_ERR(res, 400, "invalid-application", { requestId });
  const { kind, people, lecture } = application;
  const to = recipient(kind);
  if (!to) {
    if (people.some((person) => !/@example\.(com|net|org)$/i.test(person.email))) {
      return REQ_ERR(res, 400, "test-email-required", { requestId });
    }
    return REQ_OK(res, { requestId, test: true });
  }

  const limited = await enforcePublicFormRateLimit(kv, req, "ritualistic-application");
  if (!limited.ok) return REQ_ERR(res, limited.unavailable ? 503 : 429, "application-rate-limit", { requestId });
  if (!resend || !RESEND_FROM) return REQ_ERR(res, 503, "application-email-unavailable", { requestId });

  const details = people.map((person, index) => [
    kind === "team" ? `Team member ${index + 1}` : "Entrant",
    ...Object.entries(fields).map(([key, label]) => `${label}: ${person[key] || "—"}`),
  ].join("\n")).join("\n\n");
  try {
    const result = await resend.emails.send({
      from: RESEND_FROM, to: [to], reply_to: people[0].email,
      subject: `Ritualistic Excellence — ${kind} application`,
      text: [details, lecture && `Selected lecture: ${lecture}`, "Participation confirmed."]
        .filter(Boolean).join("\n\n"),
    });
    if (result?.error || !(result?.data?.id || result?.id)) {
      return REQ_ERR(res, 502, "application-email-failed", { requestId });
    }
    return REQ_OK(res, { requestId, test: false });
  } catch {
    return REQ_ERR(res, 502, "application-email-failed", { requestId });
  }
}
