import { expect, test } from "vitest";
import { boundsIn, draftAsJson, linksIn, shortfall, toDraft, toItem } from "../model/aiForms";
import { fieldBlock } from "../model/draftForm";

const allowed = { hidden: true, advanced: true, calc: true, quiz: true };

test("a number's limits become real limits, from the model or from its own words", () => {
  expect(toItem({ kind: "question", type: "number", title: "Tickets", help: "", low: 1, high: 10 })).toMatchObject({ min: 1, max: 10 });
  // Written into the help but not set: the words are read back.
  expect(toItem({ kind: "question", type: "number", title: "Tickets", help: "Enter a number between 1 and 10" })).toMatchObject({ min: 1, max: 10 });
  const item = toItem({ kind: "question", type: "number", title: "Guests", help: "Up to 50" });
  expect(item).toMatchObject({ max: 50 });
  expect(item).not.toHaveProperty("min");
  // Limits the wrong way round are not kept.
  expect(toItem({ kind: "question", type: "number", title: "Tickets", help: "", low: 10, high: 1 })).not.toHaveProperty("min");
  // Only a number question takes them.
  expect(toItem({ kind: "question", type: "short-text", title: "Between 1 and 10 words" })).not.toHaveProperty("min");
});

test("limits reach the saved question and survive a revision", () => {
  const draft = toDraft({ title: "Event", items: [{ kind: "question", type: "number", title: "Tickets", help: "", low: 1, high: 10 }] })!.draft;
  const field = draft.items[0]!;
  if (field.kind !== "field") throw new Error("expected a question");
  expect(fieldBlock(field, allowed, false)).toMatchObject({ validation: { min: 1, max: 10 } });
  expect(toDraft(JSON.parse(draftAsJson(draft)))!.draft.items[0]).toMatchObject({ min: 1, max: 10 });
});

test("boundsIn reads the usual ways of saying a limit", () => {
  expect(boundsIn("from 2 to 1,000")).toEqual({ min: 2, max: 1000 });
  expect(boundsIn("At least 3, no more than 8")).toEqual({ min: 3, max: 8 });
  expect(boundsIn("How many?")).toEqual({});
});

test("a video is kept only when it is one the person linked to", () => {
  const made = { kind: "content", type: "video", title: "Keynote", videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" };
  expect(toItem(made, false, [])).toBeNull();
  expect(toItem(made, false, ["https://youtu.be/dQw4w9WgXcQ"])).toMatchObject({ type: "video" });
  expect(linksIn("Use https://vimeo.com/76979871 and https://example.com/page")).toEqual(["https://vimeo.com/76979871"]);
});

test("a draft short of what was asked says so", () => {
  const draft = toDraft({
    title: "Event",
    items: [
      { kind: "question", type: "short-text", title: "Your name" },
      { kind: "question", type: "email", title: "Your email" },
    ],
  })!.draft;
  expect(shortfall("A registration form with 45 questions", draft)).toBe("It has 2 of the 45 questions you asked for. Ask me to add the rest.");
  expect(shortfall("Use every question type", draft)).toMatch(/^It leaves out long-text, phone, .*nps, hidden\. Ask me/);
  expect(shortfall("A short registration form", draft)).toBe("");
});
