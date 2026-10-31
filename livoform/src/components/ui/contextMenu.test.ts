import { describe, expect, test } from "vitest";
import { fileNameOf, placeAtPoint } from "./contextMenuTarget";
import { menuItems } from "./MenuList";

const noop = () => {};

describe("placeAtPoint", () => {
  const W = 200;
  const H = 150;

  test("opens down and to the right of the pointer when there is room", () => {
    expect(placeAtPoint(100, 100, W, H, 1280, 800)).toEqual({ left: 100, top: 100 });
  });

  test("flips left near the right edge and up near the bottom", () => {
    expect(placeAtPoint(1200, 760, W, H, 1280, 800)).toEqual({ left: 1000, top: 610 });
  });

  test("never leaves the screen, even when it fits neither way", () => {
    // A phone in landscape: taller than the room above or below the pointer.
    const { left, top } = placeAtPoint(150, 100, W, 300, 320, 320);
    expect(left).toBeGreaterThanOrEqual(8);
    expect(left + W).toBeLessThanOrEqual(320 - 8);
    expect(top).toBe(8);
  });

  test("opens to the left first in right-to-left text, and flips right when that runs out", () => {
    expect(placeAtPoint(600, 100, W, H, 1280, 800, true)).toEqual({ left: 400, top: 100 });
    expect(placeAtPoint(50, 100, W, H, 1280, 800, true)).toEqual({ left: 50, top: 100 });
  });
});

describe("menuItems", () => {
  test("drops conditional entries that are off", () => {
    const items = menuItems([{ label: "Open", onSelect: noop }, false, null, undefined, "", 0, { label: "Delete", onSelect: noop }]);
    expect(items.map((i) => i.label)).toEqual(["Open", "Delete"]);
  });

  test("never starts with a rule, when the first item asked for one", () => {
    const items = menuItems([false, { label: "Delete", onSelect: noop, divide: true }, { label: "Undo", onSelect: noop, divide: true }]);
    expect(items[0].divide).toBe(false);
    expect(items[1].divide).toBe(true);
  });
});

describe("fileNameOf", () => {
  test("is the last part of the picture's path", () => {
    expect(fileNameOf("https://cdn.example.com/a/b/logo%20final.png?v=2")).toBe("logo final.png");
  });

  test("falls back to 'image' when the address has no name", () => {
    expect(fileNameOf("data:image/png;base64,AAAA")).toBe("image");
    expect(fileNameOf("https://example.com/")).toBe("image");
  });

  test("drops characters a file name cannot hold", () => {
    expect(fileNameOf("https://example.com/a%3Ab%2Ac.png")).toBe("abc.png");
  });
});
