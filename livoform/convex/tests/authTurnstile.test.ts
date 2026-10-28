import { afterEach, expect, test, vi } from "vitest";
import { api } from "../_generated/api";
import { backend } from "./fixtures.helpers";

/**
 * Signing in, signing up and asking for a reset code need the sign-in card's
 * Turnstile token when the deployment has a Turnstile secret.
 */

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

/** Cloudflare passes only the token "good"; anything else to Resend etc. succeeds. */
function fakeCloudflare(down = false) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      if (String(url).includes("turnstile/v0/siteverify")) {
        if (down) throw new Error("unreachable");
        const token = new URLSearchParams(String(init?.body)).get("response");
        return new Response(JSON.stringify({ success: token === "good" }), { status: 200 });
      }
      return new Response(JSON.stringify({ id: "sent" }), { status: 200, headers: { "Content-Type": "application/json" } });
    }),
  );
}

const signIn = (t: ReturnType<typeof backend>, flow: string, turnstile?: string) =>
  t
    .action(api.auth.signIn, { provider: "password", params: { flow, email: "ann@example.com", password: "a-long-password-1", ...(turnstile ? { turnstile } : {}) } })
    .then(() => "passed check", (e: { data?: { code?: string }; message?: string }) => (e.data?.code === "human" ? "refused" : "passed check"));

test("sign-in, sign-up and reset need a Turnstile pass when the deployment has a secret", async () => {
  vi.stubEnv("TURNSTILE_SECRET_KEY", "secret");
  fakeCloudflare();
  const t = backend();
  for (const flow of ["signIn", "signUp", "reset"]) {
    expect(await signIn(t, flow)).toBe("refused");
    expect(await signIn(t, flow, "forged")).toBe("refused");
    expect(await signIn(t, flow, "good")).toBe("passed check");
  }
});

test("without a secret, or with Cloudflare unreachable, nobody is stopped", async () => {
  fakeCloudflare();
  const t = backend();
  expect(await signIn(t, "signIn")).toBe("passed check");
  vi.stubEnv("TURNSTILE_SECRET_KEY", "secret");
  fakeCloudflare(true);
  expect(await signIn(t, "signIn", "anything")).toBe("passed check");
});
