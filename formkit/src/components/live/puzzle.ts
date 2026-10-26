/**
 * The spam-check fallback when Turnstile cannot run: finds a number whose
 * SHA-256 with the server's challenge starts with `bits` zero bits
 * (publicForm.puzzle / solvePuzzle). About a second in a browser.
 */
export async function solve(challenge: string, bits: number): Promise<string> {
  const enc = new TextEncoder();
  for (let n = 0; n < 1 << 26; n++) {
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(`${challenge}:${n}`)));
    if (leadingZeros(digest) >= bits) return String(n);
  }
  throw new Error("puzzle");
}

export function leadingZeros(digest: Uint8Array) {
  let zeros = 0;
  for (const byte of digest) {
    if (byte === 0) {
      zeros += 8;
      continue;
    }
    return zeros + Math.clz32(byte) - 24;
  }
  return zeros;
}
