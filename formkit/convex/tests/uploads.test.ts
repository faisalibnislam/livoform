import { expect, test } from "vitest";
import { api } from "../_generated/api";
import { backend, form, person } from "./fixtures.helpers";

async function stored(t: ReturnType<typeof backend>, type: string, bytes = 10) {
  return await t.run((ctx) => ctx.storage.store(new Blob([new Uint8Array(bytes)], { type })));
}

test("a respondent cannot upload a web page or script, whatever the question accepts", async () => {
  const t = backend();
  const owner = await person(t, "owner@example.com");
  const formId = await form(t, owner.userId, { status: "draft", security: { spam: false, rateLimit: false, multiple: true } });
  const q = await owner.as.mutation(api.blocks.add, { formId, kind: "field", type: "file", title: "Your CV" });
  await owner.as.mutation(api.forms.publish, { formId });
  const send = (fileId: Awaited<ReturnType<typeof stored>>, fileName: string) =>
    t.mutation(api.publicForm.submit, { formId, partial: false, answers: [{ blockId: q, fileId, fileName }] });

  const page = await stored(t, "text/html");
  await expect(send(page, "cv.html")).rejects.toThrow(/can’t be uploaded/);
  await expect(send(await stored(t, "application/octet-stream"), "cv.svg")).rejects.toThrow(/can’t be uploaded/);
  await expect(send(await stored(t, "application/pdf"), "cv.pdf")).resolves.toBeTruthy();
});

test("an avatar that is not a picture is refused", async () => {
  // convex-test keeps no content type for stored files, so every upload here
  // reads as "not a picture"; the real deployment keeps the browser's.
  const t = backend();
  const me = await person(t, "me@example.com");
  await expect(me.as.mutation(api.users.setAvatar, { storageId: await stored(t, "text/html") })).rejects.toThrow(/PNG/);
  await expect(me.as.mutation(api.users.setAvatar, { storageId: null })).resolves.toBeNull();
});
