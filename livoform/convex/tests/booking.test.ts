import { expect, test } from "vitest";
import { api } from "../_generated/api";
import { bookingEmbed } from "../model/booking";
import { REPORT_ONLY_CSP, strictCsp } from "../../src/lib/csp";
import { backend, form, person } from "./fixtures.helpers";

test("a Meetrao link becomes the page Meetrao lets other sites frame", () => {
  const own = "https://meetrao.com/embed/adam/30-minute-consultation";
  for (const link of ["https://meetrao.com/adam/30-minute-consultation", "meetrao.com/adam/30-minute-consultation/", " https://www.meetrao.com/adam/30-minute-consultation?utm_source=x#top ", own])
    expect(bookingEmbed(link)).toBe(own);
  expect(bookingEmbed("https://meetrao.com/acme/adam/intro")).toBe("https://meetrao.com/embed/adam/intro?company=acme");
  expect(bookingEmbed("https://meetrao.com/embed/adam/intro?company=acme&next=evil")).toBe("https://meetrao.com/embed/adam/intro?company=acme");
  expect(bookingEmbed("https://meetrao.com/team/sales/intro")).toBe("https://meetrao.com/embed/team/sales/intro");
  expect(bookingEmbed("https://meetrao.com/embed/team/sales/intro")).toBe("https://meetrao.com/embed/team/sales/intro");
});

test("nothing else can be framed", () => {
  for (const link of [
    "",
    "not a link",
    "javascript:alert(1)//meetrao.com/a/b",
    "data:text/html,meetrao.com/a/b",
    "https://evil.example/adam/intro",
    "https://meetrao.com.evil.example/adam/intro",
    "https://evilmeetrao.com/adam/intro",
    "https://staging.meetrao.com/adam/intro",
    "https://meetrao.com@evil.example/adam/intro",
    "https://meetrao.com:8443/adam/intro",
    "https://meetrao.com/",
    "https://meetrao.com/adam",
    "https://meetrao.com/team/sales",
    "https://meetrao.com/settings/notifications",
    "https://meetrao.com/booking/b1/cancel",
    "https://meetrao.com/adam/%2e%2e%2fsettings",
    "https://meetrao.com/embed/a/b/c",
  ])
    expect(bookingEmbed(link), link).toBeNull();
});

test("the policy lets pages frame Meetrao's own address and no wider one", async () => {
  for (const policy of [REPORT_ONLY_CSP, await strictCsp("n")]) {
    const frames = policy.split("; ").find((d) => d.startsWith("frame-src "))!.split(" ").slice(1);
    expect(frames).toEqual(["'self'", "https://challenges.cloudflare.com", "https://www.youtube-nocookie.com", "https://player.vimeo.com", "https://meetrao.com"]);
  }
});

test("a booking step is saved only with a Meetrao link, reaches the live form, and is never an answer", async () => {
  const t = backend();
  const owner = await person(t, "owner@example.com");
  const formId = await form(t, owner.userId, { status: "draft", slug: "book", security: { spam: false, rateLimit: false, multiple: true } });
  const name = await owner.as.mutation(api.blocks.add, { formId, kind: "field", type: "name", title: "Your name" });
  const step = await owner.as.mutation(api.blocks.add, { formId, kind: "content", type: "booking", title: "Pick a time" });
  await expect(owner.as.mutation(api.blocks.update, { blockId: step, patch: { bookingUrl: "https://evil.example/a/b" } })).rejects.toThrow(/Meetrao/);
  await owner.as.mutation(api.blocks.update, { blockId: step, patch: { bookingUrl: "https://meetrao.com/adam/intro" } });
  await owner.as.mutation(api.forms.publish, { formId });

  expect(await t.run((ctx) => ctx.db.get(step))).toMatchObject({ kind: "content", type: "booking", bookingUrl: "https://meetrao.com/adam/intro" });
  const { responseId } = await t.mutation(api.publicForm.submit, { formId, partial: false, answers: [{ blockId: name, value: "Sam" }] });
  expect(await t.run((ctx) => ctx.db.get(responseId))).toMatchObject({ totalCount: 1, answers: [{ value: "Sam" }] });
});
