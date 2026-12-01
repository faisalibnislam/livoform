// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { formCard } from "./og";

/** Stands in for the renderer: it fails, when read, on any text `breaks` matches. */
const renderer = vi.hoisted(() => ({ breaks: /(?!)/, tried: [] as string[] }));

vi.mock("next/og", () => ({
  ImageResponse: class {
    status = 200;
    headers = new Headers({ "content-type": "image/png" });
    constructor(private picture: unknown) {}
    async arrayBuffer() {
      const drawn = JSON.stringify(this.picture);
      renderer.tried.push(drawn);
      if (renderer.breaks.test(drawn)) throw new Error("lookupType: 5 - substFormat: 3 is not yet supported");
      return new TextEncoder().encode(drawn).buffer;
    }
  },
}));

const card = (title: string, owner: string | null, about: string | null) => formCard({ title, owner, about, color: null });

beforeEach(() => {
  // No fonts from the network: the card falls back to the default one.
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
  vi.spyOn(console, "warn").mockImplementation(() => {});
  renderer.breaks = /(?!)/;
  renderer.tried = [];
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("draws the owner's text in any script the renderer can handle", async () => {
  const response = await card("Sign up", "Sam", "مرحبا");
  expect(await response.text()).toContain("مرحبا");
  expect(response.headers.get("content-type")).toBe("image/png");
  expect(renderer.tried).toHaveLength(1);
});

it("leaves out the text it cannot draw and keeps the rest", async () => {
  renderer.breaks = /ه/;
  const response = await card("Sign up", "Sam", "ه");
  const drawn = await response.text();
  expect(response.status).toBe(200);
  expect(drawn).toContain("Sign up");
  expect(drawn).toContain("Sam");
  expect(drawn).not.toContain("ه");
});

it("names the card generically when the title itself cannot be drawn", async () => {
  renderer.breaks = /ه/;
  const drawn = await (await card("ه", "Sam", null)).text();
  expect(drawn).toContain("This form");
  expect(drawn).toContain("Sam");
});

it("still returns a card when Latin text fails too", async () => {
  renderer.breaks = /Sam/;
  const drawn = await (await card("Sign up", "Sam", "Hello")).text();
  expect(drawn).toContain("This form");
  expect(drawn).not.toContain("Sam");
  expect(renderer.tried).toHaveLength(3);
});
