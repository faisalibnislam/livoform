import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DraftArea, DraftPill } from "@/components/app/editor/Draft";
import { Field, Input, ProgressBar } from "./index";
import { NumberField } from "./NumberField";

const none = () => {};

describe("Field", () => {
  it.each([
    ["Input", <Input key="i" defaultValue="" />],
    ["NumberField", <NumberField key="n" defaultValue={1} />],
    ["DraftPill", <DraftPill key="p" value="" onCommit={none} />],
    ["a numeric DraftPill", <DraftPill key="d" numeric value="1" onCommit={none} />],
    ["DraftArea", <DraftArea key="a" value="" onCommit={none} />],
  ])("names a %s by its label", (_, control) => {
    const html = renderToStaticMarkup(<Field label="Form name">{control}</Field>);
    const target = /<label[^>]*for="([^"]+)"/.exec(html)?.[1];
    expect(target).toBeTruthy();
    expect(html).toMatch(new RegExp(`<(input|textarea)[^>]*id="${target}"`));
  });
});

it("a progress bar says what it measures", () => {
  expect(renderToStaticMarkup(<ProgressBar label="AI edits" value={40} />)).toContain('aria-label="AI edits"');
});
