const test = require("node:test");
const assert = require("node:assert");
const { flatten, questionFields, listResponses } = require("./lib");

test("a webhook delivery and an API row flatten to the same fields", () => {
  const answers = [
    { key: "budget", question: "What is your budget?", value: "5000" },
    { key: null, question: "What do you need?", value: ["Brand", "Web"] },
    { key: "cv", question: "Your CV", value: "cv.pdf", fileUrl: "https://files.example/cv" },
  ];
  const hook = flatten({
    event: "response.created",
    form: { id: "f1", title: "Onboarding" },
    response: { id: "r1", submittedAt: "2026-10-14T09:30:00.000Z", respondent: { name: "Sam", email: "sam@example.com" }, answers },
  });
  const row = flatten({ id: "r1", formId: "f1", submittedAt: "2026-10-14T09:30:00.000Z", respondent: { name: "Sam", email: "sam@example.com" }, answers });
  assert.deepStrictEqual({ ...hook, form_title: undefined }, row);
  assert.strictEqual(row.budget, "5000");
  assert.strictEqual(row["What do you need?"], "Brand, Web");
  assert.strictEqual(row.cv, "https://files.example/cv");
});

/** A stand-in for Zapier's z.request that answers from a table of URL endings. */
const fakeZ = (routes) => ({
  request: async ({ url }) => ({ json: routes[Object.keys(routes).find((end) => url.endsWith(end))] }),
});

test("each question on the form becomes an output field, named as its answer is", async () => {
  const z = fakeZ({
    "/forms/f1": {
      questions: [
        { key: "budget", title: "What is your budget?" },
        { key: null, title: "What do you need?" },
        { key: "email", title: "Your email" },
        { key: "budget", title: "Budget again" },
      ],
    },
  });
  const fields = await questionFields(z, { inputData: { form: "f1" } });
  assert.deepStrictEqual(fields, [
    { key: "budget", label: "What is your budget?" },
    { key: "What do you need?", label: "What do you need?" },
  ]);
  assert.deepStrictEqual(await questionFields(z, { inputData: {} }), []);
});

test("responses from the API carry their form's title, as a webhook delivery does", async () => {
  const z = fakeZ({
    "/forms/f1": { id: "f1", title: "Onboarding" },
    "/forms/f1/responses": { data: [{ id: "r1", formId: "f1", submittedAt: "2026-10-14T09:30:00.000Z", respondent: {}, answers: [] }] },
  });
  const [row] = await listResponses(z, { inputData: { form: "f1" } }, "responses", {});
  assert.strictEqual(row.form_title, "Onboarding");
  assert.strictEqual(row.form_id, "f1");
});
