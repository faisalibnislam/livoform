type Askable = { _id: string; kind: string; type?: string | null; key?: string | null; options?: string[] | null; defaultValue?: string | null };
type Prefill = { value?: string; values?: string[] };

/**
 * Answers a link carries (every plan): ?budget=5000 fills the question keyed
 * "budget", and a hidden field takes its value from the link or its default.
 * A choice only takes a value that is one of its options.
 *
 * Anyone can change a link, so none of this says who somebody is.
 */
export function prefilled(blocks: Askable[], search: string): Record<string, Prefill> {
  const params = new URLSearchParams(search);
  const out: Record<string, Prefill> = {};
  for (const b of blocks) {
    if (b.kind !== "field" || !b.key) continue;
    const raw = params.get(b.key);
    if (b.type === "hidden") {
      const value = (raw ?? b.defaultValue ?? "").slice(0, 500);
      if (value) out[b._id] = { value };
      continue;
    }
    if (!raw) continue;
    const options = b.type === "yes-no" ? ["Yes", "No"] : (b.options ?? []);
    const match = (v: string) => options.find((o) => o.toLowerCase() === v.trim().toLowerCase());
    if (b.type === "multi-choice") {
      const values = raw.split(",").map(match).filter((v): v is string => !!v);
      if (values.length) out[b._id] = { values };
    } else if (["single-choice", "dropdown", "yes-no"].includes(b.type ?? "")) {
      const v = match(raw);
      if (v) out[b._id] = { value: v };
    } else if (!["file", "signature", "voice", "matrix", "ranking"].includes(b.type ?? "")) {
      out[b._id] = { value: raw.slice(0, 2000) };
    }
  }
  return out;
}
