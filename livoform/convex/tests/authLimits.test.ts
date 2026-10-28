import { afterEach, expect, test, vi } from "vitest";
import { api } from "../_generated/api";
import { breached } from "../model/pwned";
import { originAllowed } from "../model/webauthn";
import { backend, person, type Backend } from "./fixtures.helpers";

afterEach(() => vi.unstubAllGlobals());

/** SHA-1 of the password, upper-case hex, as the breach range API speaks it. */
async function sha1(text: string) {
  const d = new Uint8Array(await crypto.subtle.digest("SHA-1", new TextEncoder().encode(text)));
  return Array.from(d, (b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
}

/** The breach range API knows `leaked`; any email send succeeds. */
async function fakeServices(leaked: string) {
  const hash = await sha1(leaked);
  const asked: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      asked.push(String(url));
      if (String(url).includes("pwnedpasswords.com/range/")) {
        const prefix = String(url).split("/").pop();
        return new Response(prefix === hash.slice(0, 5) ? `${hash.slice(5)}:42\r\nABCDEF:0` : "ABCDEF:0", { status: 200 });
      }
      return new Response(JSON.stringify({ id: "sent" }), { status: 200, headers: { "Content-Type": "application/json" } });
    }),
  );
  return asked;
}

async function account(t: Backend, email: string) {
  await t.run(async (ctx) => {
    const userId = await ctx.db.insert("users", { email });
    await ctx.db.insert("authAccounts", { userId, provider: "password", providerAccountId: email });
  });
}

test("a password from a known breach is refused, sending only the start of its hash", async () => {
  const asked = await fakeServices("password12345");
  expect(await breached("password12345")).toBe(true);
  expect(await breached("a-much-better-passphrase")).toBe(false);
  expect(asked.every((u) => /range\/[0-9A-F]{5}$/.test(u))).toBe(true);

  const t = backend();
  await expect(
    t.action(api.auth.signIn, { provider: "password", params: { flow: "signUp", email: "new@example.com", password: "password12345" } }),
  ).rejects.toThrow(/data breach/);
});

test("the breach check never blocks anyone when the service is down", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("offline"); }));
  expect(await breached("password12345")).toBe(false);
});

test("only a few code emails an hour go to any one address", async () => {
  await fakeServices("nothing-leaked");
  const t = backend();
  await account(t, "ann@example.com");
  const ask = () => t.action(api.auth.signIn, { provider: "password", params: { flow: "reset", email: "Ann@example.com" } }).then(() => "sent", (e: Error) => e.message);
  const results: string[] = [];
  for (let i = 0; i < 6; i++) results.push(await ask());
  expect(results.slice(0, 5).every((r) => !/several codes/.test(r))).toBe(true);
  expect(results[5]).toMatch(/several codes/);
});

test("asking to change the sign-in email is limited too", async () => {
  const t = backend();
  const me = await person(t, "me@example.com");
  for (let i = 0; i < 5; i++) await me.as.mutation(api.security.requestEmailChange, { email: `new${i}@example.com` });
  await expect(me.as.mutation(api.security.requestEmailChange, { email: "new9@example.com" })).rejects.toThrow(/several codes/);
});

test("a session that was signed out reads nothing, even with a token that hasn't run out", async () => {
  const t = backend();
  const me = await person(t, "me@example.com");
  await expect(me.as.mutation(api.security.requestEmailChange, { email: "y@example.com" })).resolves.toBeNull();
  await t.run((ctx) => ctx.db.delete(me.sessionId));
  await expect(me.as.mutation(api.security.requestEmailChange, { email: "x@example.com" })).rejects.toThrow(/Sign in/);
});

test("passkeys answer only livoform.com and www, not other subdomains", () => {
  expect(originAllowed("https://livoform.com", "livoform.com")).toBe(true);
  expect(originAllowed("https://www.livoform.com", "livoform.com")).toBe(true);
  expect(originAllowed("https://forms.livoform.com", "livoform.com")).toBe(false);
  expect(originAllowed("https://livoform.com:8443", "livoform.com")).toBe(false);
  expect(originAllowed("http://livoform.com", "livoform.com")).toBe(false);
});
