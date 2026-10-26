const { BASE_FIELDS, questionFields, listResponses } = require("../lib");

/** Find a response to a form by anything it says: an email address, a name, a word. */
module.exports = {
  key: "find_response",
  noun: "Response",
  display: { label: "Find Response", description: "Finds a response to a form by an email address, a name or any word in it." },
  operation: {
    inputFields: [
      { key: "form", label: "Form", required: true, dynamic: "forms.id.title", helpText: "The form to look in." },
      { key: "query", label: "Look for", required: true, helpText: "An email address, a name, or any word in the answers." },
    ],
    perform: (z, bundle) => listResponses(z, bundle, "search", { q: bundle.inputData.query, limit: 5 }),
    sample: {
      id: "j57c0000",
      form_id: "k17a0000",
      form_title: "Client onboarding",
      submitted_at: "2026-10-14T09:30:00.000Z",
      name: "Sam Taylor",
      email: "sam@example.com",
    },
    outputFields: [...BASE_FIELDS, questionFields],
  },
};
