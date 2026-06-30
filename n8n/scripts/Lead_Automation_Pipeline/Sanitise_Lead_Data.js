// Sanitise and enrich incoming lead data
const body = $json.body;

const name = (body.name || "").trim();
const email = (body.email || "").trim().toLowerCase();
const company = (body.company || "Unknown Company").trim();
const budget = parseInt(body.budget) || 0;
const message = (body.message || "").trim();
const source = (body.source || "unknown").trim();

if (!email.includes("@")) {
  throw new Error(`Invalid email address: ${email}`);
}

const emailDomain = email.split("@")[1];

return {
  json: {
    name,
    email,
    company,
    budget,
    message,
    source,
    emailDomain,
    submittedAt: new Date().toISOString()
  }
};
