import type { LegalSection } from "./legal";

/**
 * livoform.com/api-docs - API v2 (every plan), the MCP server for AI
 * assistants, webhook signatures, and the first, read-only API (v1).
 */
export const API_DOCS: LegalSection[] = [
  {
    id: "overview",
    title: "Overview",
    paras: [
      "The Livoform API builds forms, edits their drafts, publishes them, and reads and tags their responses. It is on every plan and answers in JSON. Summaries and AI insight reports are on {plans:ai.insights}.",
      "Everything lives under https://livoform.com/api/v2. Times are ISO 8601 in UTC. Forms and responses can't be deleted through the API. A webhook subscription can be removed, and a draft's questions can be removed; edits change a form's draft, which goes live only when it is published, and team approvals still apply.",
    ],
  },
  {
    id: "keys",
    title: "Authentication",
    paras: [
      "Make a key in Settings → Developers and tick only what it may do. It is shown once, so keep it somewhere safe, and revoke it there if it leaks. Send it on every request:",
    ],
    code: ['curl https://livoform.com/api/v2/forms \\\n  -H "Authorization: Bearer lf_live_…"'],
    bullets: [
      "forms:read: list forms and read their questions, logic and settings.",
      "forms:write: make new forms and change drafts.",
      "forms:publish: publish, close and reopen forms.",
      "responses:read: read responses, including names and email addresses.",
      "responses:write: mark responses new, read or reviewed, and tag them.",
      "responses:create: add responses to your own forms. It can't read any.",
      "insights:read: per-question summaries and AI insight reports ({plan:ai.insights}).",
    ],
  },
  {
    id: "limits",
    title: "Rate limits",
    paras: [
      "60 requests a minute on Free and 600 on every paid plan, for each account across all its keys and connected apps. The limit covers v2 and the first API (v1) together. Past it, requests get a 429 with the message \"Too many requests this minute.\" until the minute is up.",
    ],
  },
  {
    id: "workspaces",
    title: "Workspaces",
    paras: [
      "If you run more than one company in Livoform, each is a workspace here. GET /api/v2/workspaces lists the ones your account owns, each with its id and name. Your personal one comes first, and its id is \"me\". Companies you are only a member of are not listed.",
      "Every form has a workspace with that id and name. GET /api/v2/forms?workspace= lists one workspace's forms.",
      "Send workspace with POST /api/v2/forms to choose where a new form goes. Leave it out and the form goes to the company whose branding you use, or to your personal one. An id that isn't one of yours gets a 422. A form's workspace can't be changed through the API.",
    ],
    code: ['curl "https://livoform.com/api/v2/forms?workspace=me" \\\n  -H "Authorization: Bearer lf_live_…"'],
  },
  {
    id: "create",
    title: "Create a form",
    paras: [
      "POST /api/v2/forms with a spec makes a new draft and returns it with its question ids. Question types: short-text, long-text, email, phone, url, name, company, address, number, single-choice, multi-choice, dropdown, yes-no, date, time, rating, scale, file, signature, voice. A choice question needs at least two options. A page break is { \"kind\": \"page\", \"title\": \"…\" }.",
      "Rules show, hide or require a later question from an earlier answer. Name questions by their number (from 1, pages not counted) or their exact wording. Operators: is, is-not, contains, is-empty, is-not-empty, at-least, at-most, greater, less.",
    ],
    code: [
      `curl -X POST https://livoform.com/api/v2/forms \\
  -H "Authorization: Bearer lf_live_…" -H "Content-Type: application/json" \\
  -d '{
    "title": "Workshop sign-up",
    "welcome": { "title": "Join the workshop", "message": "Two minutes, four questions." },
    "items": [
      { "type": "name", "title": "Your name", "required": true },
      { "type": "email", "title": "Your email", "required": true },
      { "type": "single-choice", "title": "Which session?", "options": ["Morning", "Afternoon"] },
      { "type": "long-text", "title": "Any access needs?" }
    ],
    "rules": [{ "when": 3, "operator": "is", "value": "Afternoon", "action": "show", "target": 4 }],
    "theme": "sky"
  }'`,
    ],
  },
  {
    id: "edit",
    title: "Edit a draft",
    paras: [
      "PATCH /api/v2/forms/{id} changes the draft: title, description, welcome, thanks, theme, and ops, a list of steps run in order. Each step is add (with a question, and after: a question id, null for first, or left out for last), update (id with any of title, help, required, options), move (id and after), or remove (id; rules that use the question go with it). The live form does not change until it is published.",
      "GET /api/v2/forms/{id} returns the form with unpublishedChanges, the number of changes in the draft that are not live yet.",
    ],
    code: [
      `{
  "title": "Workshop sign-up (October)",
  "ops": [
    { "op": "add", "question": { "type": "yes-no", "title": "First time with us?" }, "after": null },
    { "op": "update", "id": "m9y…", "options": ["Morning", "Afternoon", "Evening"] }
  ]
}`,
    ],
  },
  {
    id: "publish",
    title: "Publish, close and reopen",
    paras: ["POST /api/v2/forms/{id}/publish puts the draft live and returns the form with its link. POST …/close stops it taking answers, keeping everything collected; POST …/reopen opens it again at the same link."],
  },
  {
    id: "responses",
    title: "Read responses",
    paras: [
      "GET /api/v2/forms/{id}/responses returns responses newest first. Add ?limit= (1 to 100, default 25), and any of status (new, read, reviewed), tag, since and until (ISO times), and complete (true or false). Follow next as ?cursor= for the page after; a filtered page can hold fewer than the limit.",
      "GET /api/v2/forms/{id}/search?q= finds responses by their answers, names and tags. GET /api/v2/responses/{id} returns one. Each has its answers (a file or voice recording has a fileUrl, and a transcript when it was written out), who sent it, its status and tags, and the AI's reading of it where there is one.",
      "PATCH /api/v2/responses/{id} with status, tags (the whole list), addTags or removeTags marks and tags it.",
    ],
  },
  {
    id: "add-response",
    title: "Add a response",
    paras: [
      "POST /api/v2/forms/{id}/responses puts an answer into one of your own published forms, such as a lead from your website. It needs the responses:create permission, which only a key or app you give it to has. answers names each question by its id or its key, and GET /api/v2/forms/{id} lists both. Hidden fields can be filled too. source is an optional label for where it came from, up to 80 characters; without it, the key's or app's name is shown.",
      "It returns 201 with the response's id and url, its page in Livoform. From there it is a normal response: it counts, your webhooks hear about it, and the form's emails go out, including a confirmation to the person if the form sends one.",
      "Send ref, your own name for the response (up to 100 characters), to make a retry safe. The same key or app sending the same ref for the same form gets 200 with the first response's id and url, and nothing is added. Refs are kept for 30 days. A refused request isn't remembered, so fix it and send the same ref again.",
    ],
    code: [
      `curl -X POST https://livoform.com/api/v2/forms/FORM_ID/responses \\
  -H "Authorization: Bearer lf_live_…" -H "Content-Type: application/json" \\
  -d '{
    "answers": { "QUESTION_ID": "Sam Lee", "email": "sam@example.com", "days": ["Mon", "Tue"] },
    "ref": "lead-1042",
    "source": "Pricing page"
  }'`,
    ],
    bullets: [
      "422: the answers don't fit. error.unknown lists names that match no question, or error.problems lists what to fix, each with the question's id and a message.",
      "409: the form isn't published, takes a payment, is a quiz, or needs an upload, a signature or a recording. Also when a choice has filled up, or the form takes one answer per person and that email address has answered.",
      "404: the form isn't on your account.",
    ],
  },
  {
    id: "insights",
    title: "Summaries and insights ({plan:ai.insights})",
    paras: [
      "GET /api/v2/forms/{id}/summary totals each question across finished responses: choices counted, ratings averaged, NPS worked out. No individual answers.",
      "GET /api/v2/forms/{id}/insights returns the latest AI insight report already written for the form, or null. New reports are written in Livoform.",
    ],
  },
  {
    id: "hooks",
    title: "Subscribe to new responses ({plan:connect.webhooks})",
    paras: [
      "POST /api/v2/hooks with formIds (up to 25 of your forms), url (a public https address) and optionally events (any of response.created, response.updated, response.paid and response.deleted; response.created when left out) and label sends those forms' responses to the address as they happen, in the webhook format below. The address must be public: not localhost, a private network or a cloud metadata address, and it is checked again before every delivery. It answers with hooks, one subscription per form, and secret, the signing secret they share. The secret is shown only this once, so keep it. A single formId and event still work.",
      "GET /api/v2/hooks lists the subscriptions the calling key or app made (add ?formId= for one form), with each one's events, whether it is on and its last delivery; never the secret. DELETE /api/v2/hooks/{id} ends one. A key or app sees and removes only its own, never another's or one made in Livoform. All three need the responses:read permission.",
      "Each key or app can have 100 subscriptions on an account and make 30 an hour; a form has at most ten connections in all. The account's owner sees each one in the form's Settings → Connections, marked with the app's or key's name, and can turn it off or remove it there. Disconnecting the app or revoking the key removes everything it subscribed. GET /api/v2/me says which account a key belongs to.",
    ],
  },
  {
    id: "mcp",
    title: "AI assistants (MCP)",
    paras: [
      "Livoform's MCP server at https://livoform.com/api/mcp lets Claude, ChatGPT, Cursor and other assistants use the API for you: build a form from a description, publish it when you say, and tell you what people said. Its tools are list_forms, get_form, create_form, update_form, publish_form, close_form, reopen_form, list_responses, get_response, search_responses, set_response_status, tag_response, form_summary and get_ai_insights. None of them can delete anything.",
      "In assistants that show apps, get_form arrives as a preview of the form and list_responses as a table you can search and sort. In Claude or ChatGPT, add a custom connector with that address: you sign in to Livoform and choose what it may do, and you can disconnect it in Settings → Developers. Tools that take a key, like Claude Code, use an API key instead:",
    ],
    code: ['claude mcp add --transport http livoform https://livoform.com/api/mcp \\\n  --header "Authorization: Bearer lf_live_…"'],
  },
  {
    id: "agents",
    title: "Forms AI agents can fill in",
    paras: [
      "When a form's owner switches on Settings → Security → Let AI agents fill it in, someone's AI assistant can answer it for them without a browser. No key is needed: GET https://livoform.com/api/agent/forms/{slug} describes the questions (their ids, keys, types, options and whether they're required), and a POST to the same address sends the answers. The form's page also names this address in a link rel=\"alternate\" tag.",
      "The answers go through the same checks as the form in a browser (its rules, required questions, places left and one answer per person), plus a spam check, at most 10 an hour from one caller and 60 an hour for the form. A reply of 422 lists what to fix, question by question. The response reaches the owner labelled as sent by an AI agent. Forms with a password, a payment, a quiz, or a required upload, signature or recording can't be filled in this way.",
    ],
    code: [
      'curl https://livoform.com/api/agent/forms/book-a-call \\\n  -H "Content-Type: application/json" \\\n  -d \'{"agent": {"name": "Ada"}, "onBehalfOf": "Sam Lee",\n       "answers": {"<question id>": "Sam Lee", "<question id>": "sam@example.com"}}\'',
    ],
  },
  {
    id: "errors",
    title: "Errors",
    bullets: [
      "400: the body is not valid JSON, or a search has no q.",
      "401: no key, or a key or token that is wrong, expired or revoked.",
      "403: the key was not given that permission, or the feature is not on the plan. When it is the plan, the error also has code \"plan_required\", so a program can tell the two apart (an app can poll GET /api/v2/forms/{id}/responses instead of subscribing).",
      "404: no such endpoint, or nothing with that id on this account.",
      "409: the form is not in a state for that (closing a draft, or publishing on a team that approves first).",
      "422: the spec or change could not be used; the message says which step and why.",
      "429: too many requests this minute, for the account across v1, v2 and connected apps.",
    ],
    code: ['{ "error": { "status": 422, "message": "ops[1]: no question m9q… on this form." } }'],
  },
  {
    id: "webhooks",
    title: "Webhook signatures",
    paras: [
      "Webhooks ({plans:connect.webhooks}, in a form's Settings → Connections) POST each new response as JSON. The Livoform-Event header says what happened (response.created, response.updated when someone changes a response they sent, response.paid, response.deleted with only the response id, or response.test; each webhook picks which it is sent). The body has the event's id, occurredAt and revision (see Webhook events), the event name, the form and the response. Livoform-Signature proves it came from Livoform:",
      "Livoform-Signature: t=<unix seconds>,v1=<hex HMAC-SHA256 of \"<t>.<raw body>\" keyed with the webhook's secret>. Check it, and refuse anything older than five minutes. In Node:",
    ],
    code: [
      `import crypto from "node:crypto";

function verify(rawBody, header, secret) {
  const parts = Object.fromEntries(header.split(",").map((p) => p.split("=")));
  const expected = crypto.createHmac("sha256", secret).update(\`\${parts.t}.\${rawBody}\`).digest("hex");
  const fresh = Math.abs(Date.now() / 1000 - Number(parts.t)) < 300;
  return fresh && crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(parts.v1 ?? ""));
}`,
    ],
  },
  {
    id: "events",
    title: "Webhook events",
    paras: [
      "Every webhook body starts with an id, occurredAt and revision. The id stays the same when a delivery is tried again and when you choose Send again, so keep the ids you have handled and skip a repeat. Two webhooks told about the same event get the same id. Events are kept for 30 days: after that, Send again makes a new event, with a new id and the response as it is now.",
      "The event holds the response as it was at occurredAt, however late it arrives. revision is a whole number that only goes up for one response. Keep the highest you have handled for each response.id and ignore an event with a lower one: a retry can arrive after newer news. A response.deleted event has a higher revision than everything before it, so nothing that arrives later should bring the response back.",
    ],
    code: [
      `{
  "id": "evt_5f0c2b7a9e314d68b1c7f2a4d9e80613",
  "occurredAt": "2026-12-27T09:30:00.000Z",
  "revision": 1,
  "event": "response.created",
  "form": { "id": "k57…", "title": "New client" },
  "response": {
    "id": "jd7…",
    "submittedAt": "2026-12-27T09:30:00.000Z",
    "respondent": { "name": "Sam Lee", "email": "sam@example.com" },
    "answers": [
      { "key": "budget", "question": "Your budget", "type": "number", "value": "1200" }
    ],
    "calculations": {},
    "payment": null
  }
}`,
    ],
  },
  {
    id: "link-values",
    title: "Carrying your own id through a form",
    paras: [
      "Add a Hidden field and give it a key, say client_id. Open the form with ?client_id=abc123 on its link and that value is saved with the response. It comes back in the webhook's answers and in GET /api/v2/responses/{id}, with the field's key. A value is cut at 500 characters. For an embedded form, put it on the form address in the embed code, not on your page's address.",
      "Anyone can change a link before they open it, so the value only says what the link said. Never treat it as proof of who someone is: don't sign anyone in, show private details or change a record because of it alone. Use it to suggest a match, then check it against something you trust.",
    ],
  },
  {
    id: "deliveries",
    title: "Webhook addresses and deliveries",
    bullets: [
      "The address must be public https. Localhost, private networks and cloud metadata addresses are refused, and the address is checked again with a DNS lookup before every delivery. One that no longer points to the public internet is logged as \"Not sent: that address does not point to the public internet.\"",
      "A failed delivery is tried again after a minute, ten minutes, an hour and four hours.",
      "The delivery log in Settings → Connections shows each delivery's status code, not what your server replied.",
    ],
  },
  {
    id: "v1",
    title: "The first API (v1)",
    paras: [
      "The first, read-only API at /api/v1 keeps working for any key: GET /api/v1/forms, /api/v1/forms/{id}, /api/v1/forms/{id}/responses (oldest first, paged with ?after= set to next) and /api/v1/responses/{id}. It shares the per-minute rate limit with v2. New code should use v2.",
    ],
  },
];

export const API_FOOT =
  "If a field you need is missing, tell us from Settings → Plan → Contact support.";
