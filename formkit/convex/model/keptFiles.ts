import type { MutationCtx } from "../_generated/server";

/**
 * Every uploaded file that something keeps: a response's answers, an
 * avatar, a company logo, a question's image, a theme's font or logo.
 * The daily sweep (files.ts) treats any upload that never shows up here as
 * abandoned. Rows are never removed, so a file once kept is never swept.
 */
export async function keepFiles(ctx: MutationCtx, ids: (string | null | undefined)[], kind: string) {
  for (const raw of ids) {
    const storageId = raw ? ctx.db.system.normalizeId("_storage", raw) : null;
    if (!storageId) continue;
    const row = await ctx.db
      .query("keptFiles")
      .withIndex("by_storage", (q) => q.eq("storageId", storageId))
      .first();
    if (!row) await ctx.db.insert("keptFiles", { storageId, kind, at: Date.now() });
  }
}

/** The files a form theme holds: its brand font and extra logos. */
export function themeFiles(theme: unknown): string[] {
  const t = (theme ?? {}) as { customFont?: { storageId?: unknown } | null; logos?: { storageId?: unknown }[] };
  return [t.customFont?.storageId, ...(Array.isArray(t.logos) ? t.logos.map((l) => l?.storageId) : [])].filter(
    (x): x is string => typeof x === "string",
  );
}

