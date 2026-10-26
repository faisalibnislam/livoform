/**
 * Shared by the trigger and the search. A response arrives in two shapes, a
 * webhook delivery and an API v2 row; Zapier needs one, so both are flattened
 * into the same fields: who sent it, when, and one field per question (by its
 * key when it has one, otherwise its wording).
 */

const API = process.env.FORMKIT_API || "https://formkit.app/api/v2";

const fieldName = (a) => a.key || a.question;

function flatten(input) {
  // A webhook delivery carries { event, form, response }; an API row is the response itself.
  const r = input.response ? input.response : input;
  const form = input.form || { id: r.formId };
  const out = {
    id: r.id,
    form_id: form.id,
    form_title: form.title || undefined,
    submitted_at: r.submittedAt,
    name: (r.respondent && r.respondent.name) || "",
    email: (r.respondent && r.respondent.email) || "",
  };
  for (const a of r.answers || []) {
    const value = Array.isArray(a.value) ? a.value.join(", ") : a.value == null ? "" : String(a.value);
    out[fieldName(a)] = a.fileUrl ? a.fileUrl : value;
  }
  return out;
}

/** The fields every response has, whatever the form asks. */
const BASE_FIELDS = [
  { key: "id", label: "Response ID" },
  { key: "form_id", label: "Form ID" },
  { key: "form_title", label: "Form Title" },
  { key: "submitted_at", label: "Submitted At", type: "datetime" },
  { key: "name", label: "Name" },
  { key: "email", label: "Email" },
];

/**
 * One output field per question on the chosen form, named as flatten() names
 * its answer, so a Zap can map them before the form has any responses.
 */
async function questionFields(z, bundle) {
  if (!bundle.inputData.form) return [];
  const res = await z.request({ url: `${API}/forms/${bundle.inputData.form}` });
  const seen = new Set(BASE_FIELDS.map((f) => f.key));
  const fields = [];
  for (const q of res.json.questions || []) {
    const key = fieldName({ key: q.key, question: q.title || "Question" });
    if (seen.has(key)) continue;
    seen.add(key);
    fields.push({ key, label: q.title || q.key });
  }
  return fields;
}

/** Responses from the API, flattened with their form's title as a webhook delivery is. */
async function listResponses(z, bundle, path, params) {
  const [form, rows] = await Promise.all([
    z.request({ url: `${API}/forms/${bundle.inputData.form}` }),
    z.request({ url: `${API}/forms/${bundle.inputData.form}/${path}`, params }),
  ]);
  const { id, title } = form.json;
  return rows.json.data.map((response) => flatten({ form: { id, title }, response }));
}

module.exports = { API, BASE_FIELDS, flatten, questionFields, listResponses };
