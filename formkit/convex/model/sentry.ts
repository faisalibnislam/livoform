/**
 * Errors the backend catches and carries on from, reported to Sentry: the
 * same project the website reports to, through Sentry's envelope endpoint,
 * so no SDK is needed. On only when the Convex deployment has SENTRY_DSN
 * (the website's NEXT_PUBLIC_SENTRY_DSN; it is a public key).
 *
 * Only what went wrong is sent: the error's name, message and stack, where
 * it was caught, and a few tags. Never function arguments, answers or user
 * details; email addresses and long tokens in messages are masked.
 *
 * Errors that are not caught are not seen here: Convex logs those, and its
 * built-in Sentry integration (a paid Convex plan) would cover them.
 *
 * Uses fetch, so it can only be called from actions.
 */

type Dsn = { endpoint: string; key: string };

export function parseDsn(dsn: string | undefined): Dsn | null {
  const m = /^https:\/\/([0-9a-f]+)@([a-z0-9.-]+)\/(\d+)$/i.exec((dsn ?? "").trim());
  return m ? { endpoint: `https://${m[2]}/api/${m[3]}/envelope/`, key: m[1]! } : null;
}

/** Email addresses and anything that looks like a key or token, masked. */
export function mask(text: string) {
  return text
    .replace(/[^\s@<>()"',;:]+@[^\s@<>()"',;:]+\.[a-z]{2,}/gi, "[email]")
    .replace(/\b(?=[A-Za-z0-9_-]*\d)[A-Za-z0-9_-]{32,}\b/g, "[token]");
}

function eventId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** The Sentry event for an error: exception, where it was caught, tags. */
export function eventFor(error: unknown, where: string, tags: Record<string, string> = {}) {
  const e = error instanceof Error ? error : new Error(typeof error === "string" ? error : "Unknown error");
  return {
    event_id: eventId(),
    timestamp: Date.now() / 1000,
    platform: "javascript",
    level: "error",
    logger: "convex",
    environment: /^https:\/\/(www\.)?livoform\.com\/?$/.test(process.env.SITE_URL ?? "") ? "production" : "development",
    server_name: "convex",
    tags: { runtime: "convex", where, ...tags },
    exception: {
      values: [
        {
          type: e.name || "Error",
          value: mask(e.message).slice(0, 1000),
          stacktrace: e.stack
            ? {
                frames: e.stack
                  .split("\n")
                  .slice(1, 30)
                  .reverse()
                  .map((line) => ({ function: mask(line.trim()).slice(0, 300), in_app: !line.includes("node_modules") })),
              }
            : undefined,
        },
      ],
    },
  };
}

/**
 * Logs a caught error and sends it to Sentry. Never throws, and gives up
 * after three seconds, so reporting cannot break what it reports on.
 */
export async function reportError(error: unknown, where: string, tags?: Record<string, string>) {
  // Convex keeps its logs too: masked there as well, stack and all.
  console.error(where, mask(error instanceof Error ? (error.stack ?? error.message) : String(error)));
  const dsn = parseDsn(process.env.SENTRY_DSN);
  if (!dsn) return;
  const event = eventFor(error, where, tags);
  const envelope = [
    JSON.stringify({ event_id: event.event_id, sent_at: new Date().toISOString() }),
    JSON.stringify({ type: "event" }),
    JSON.stringify(event),
  ].join("\n");
  try {
    await fetch(dsn.endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-sentry-envelope",
        "X-Sentry-Auth": `Sentry sentry_version=7, sentry_key=${dsn.key}, sentry_client=livoform-convex/1.0`,
      },
      body: envelope,
      signal: AbortSignal.timeout(3000),
    });
  } catch {
    /* Sentry unreachable: the console line above is still in Convex's logs. */
  }
}
