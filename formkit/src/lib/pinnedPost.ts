import "server-only";
import { request } from "node:https";
import { lookup as dnsLookup, type LookupAddress } from "node:dns";
import { privateAddress, publicHttps } from "../../convex/model/publicUrl";

/**
 * A webhook delivery that connects only to the addresses it checked.
 *
 * Checking a name and then letting fetch() resolve it again leaves a gap: a
 * name can answer with a public address for the check and a private one for
 * the connection (DNS rebinding). Here the connection's own lookup is the
 * check: every address the name resolves to must be public, or nothing is
 * sent, and the socket connects to one of exactly those addresses (TLS still
 * checks the certificate against the name).
 */

type Lookup = (hostname: string, options: { all?: boolean; family?: number }, cb: (...a: unknown[]) => void) => void;

/** The connection's lookup: public addresses only, all of them, or an error. */
export const publicOnlyLookup: Lookup = (hostname, options, cb) => {
  dnsLookup(hostname, { all: true, verbatim: true }, (err, addresses: LookupAddress[]) => {
    if (err) return cb(err);
    if (!addresses.length || addresses.some((a) => privateAddress(a.address))) {
      return cb(Object.assign(new Error("not public"), { code: "ENOTPUBLIC" }));
    }
    if (options.all) return cb(null, addresses);
    cb(null, addresses[0]!.address, addresses[0]!.family);
  });
};

export type Delivered = { status: number; statusText?: string } | { error: "not-public" | "timeout" | "connect" };

export function pinnedPost(url: string, headers: Record<string, string>, body: string, timeoutMs = 10_000): Promise<Delivered> {
  const checked = publicHttps(url);
  if (!checked) return Promise.resolve({ error: "not-public" });
  return new Promise((resolve) => {
    const req = request(
      checked,
      { method: "POST", headers: { ...headers, "Content-Length": Buffer.byteLength(body).toString() }, lookup: publicOnlyLookup as never, timeout: timeoutMs },
      (res) => {
        // Only the status is kept; the reply itself is never read.
        res.resume();
        res.destroy();
        resolve({ status: res.statusCode ?? 0, statusText: res.statusMessage });
      },
    );
    req.on("timeout", () => {
      req.destroy();
      resolve({ error: "timeout" });
    });
    req.on("error", (e: NodeJS.ErrnoException) => resolve({ error: e.code === "ENOTPUBLIC" ? "not-public" : "connect" }));
    req.end(body);
  });
}
