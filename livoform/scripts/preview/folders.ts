import { ConvexError } from "convex/values";
import { fixtureFor } from "./fixtures";

/**
 * The Forms page's list and folders, working: ?lf_folders=1 starts with some
 * folders, ?lf_many=300 with that many forms, ?lf_role=viewer without the right
 * to organise them. Changes last until the page is reloaded.
 */
type Form = { _id: string; title: string; description: string | null; status: string; responses: number; completionRate: number; updatedAt: number; deletedAt?: number | null };
type Folder = { _id: string; name: string; parentId: string | null };
type Args = { filter?: string; sort?: string; search?: string; folder?: string; limit?: number };

const flag = (name: string) => (typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get(name));
let state: { forms: Form[]; counts: Record<string, number>; folders: Folder[]; at: Map<string, string> } | null = null;
let version = 0;
const listeners = new Set<() => void>();
export const previewChanges = () => version;
export function onPreviewChange(f: () => void) {
  listeners.add(f);
  return () => void listeners.delete(f);
}

function start() {
  if (state) return state;
  const base = fixtureFor("forms:list") as { forms: Form[]; counts: Record<string, number> };
  const many = Number(flag("lf_many") ?? 0);
  const extra = Array.from({ length: many }, (_, i) => ({ ...base.forms[i % base.forms.length]!, _id: `many${i}`, title: `Made-up form ${String(i + 1).padStart(4, "0")}`, updatedAt: base.forms[0]!.updatedAt - (i + 1) * 3_600_000 }));
  const forms = [...base.forms, ...extra];
  const on = flag("lf_folders") !== null;
  state = {
    forms,
    counts: many ? { ...base.counts, all: forms.length } : base.counts,
    folders: on ? [{ _id: "d1", name: "Acme Ltd", parentId: null }, { _id: "d2", name: "Hiring", parentId: "d1" }, { _id: "d3", name: "Northwind", parentId: null }] : [],
    at: new Map(on ? [[forms[0]!._id, "d1"], [forms[1]!._id, "d2"], ...extra.slice(0, Math.floor(many / 2)).map((f) => [f._id, "d3"] as [string, string])] : []),
  };
  return state;
}

export function formsList({ filter = "all", sort = "updated", search, folder: asked, limit = Infinity }: Args) {
  const { forms, counts, folders, at } = start();
  const byName = [...folders].sort((a, b) => a.name.localeCompare(b.name));
  const tree = byName.filter((f) => !f.parentId).flatMap((f) => [f, ...byName.filter((c) => c.parentId === f._id)]);
  const where = (f: Form) => folders.find((d) => d._id === at.get(f._id));
  const inside = (f: Form, id: string) => where(f)?._id === id || where(f)?.parentId === id;
  const folder = asked === "none" || folders.some((f) => f._id === asked) ? asked! : "all";
  const scoped = folder === "all" || search ? forms : forms.filter((f) => (folder === "none" ? !where(f) : inside(f, folder)));
  const term = search?.toLowerCase();
  const rows = scoped
    .filter((f) => filter === "all" || filter === "deleted" || f.status === filter)
    .filter((f) => !term || f.title.toLowerCase().includes(term))
    .sort((a, b) =>
      sort === "title" ? a.title.localeCompare(b.title) : sort === "responses" ? b.responses - a.responses : sort === "completion" ? b.completionRate - a.completionRate : b.updatedAt - a.updatedAt,
    );
  const count = (s: string) => scoped.filter((f) => f.status === s).length;
  return {
    folder,
    folders: tree.map((f) => ({ ...f, count: forms.filter((x) => inside(x, f._id)).length })),
    unfiled: forms.filter((f) => !where(f)).length,
    canOrganize: flag("lf_role") !== "viewer",
    owns: flag("lf_role") === null,
    counts: folder === "all" ? counts : { ...counts, all: scoped.length, draft: count("draft"), published: count("published"), closed: count("closed"), archived: count("archived") },
    total: rows.length,
    more: rows.length > limit,
    forms: rows.slice(0, limit).map((f) => {
      const d = where(f);
      const parent = folders.find((p) => p._id === d?.parentId);
      return { ...f, folder: d ? { _id: d._id, name: parent ? `${parent.name} / ${d.name}` : d.name } : null };
    }),
  };
}

export function changeFolders(name: string, a: { name: string; parentId?: string; folderId: string | null; formIds: string[] }) {
  const s = start();
  let made: string | null = null;
  const taken = (parentId: string | null, self?: string) => s.folders.some((f) => f._id !== self && f.parentId === parentId && f.name.toLowerCase() === a.name.trim().toLowerCase());
  if (name === "folders:create") {
    if (taken(a.parentId ?? null)) throw new ConvexError(`There is already a folder called ${a.name.trim()} here.`);
    made = `new${s.folders.length}`;
    s.folders = [...s.folders, { _id: made, name: a.name.trim(), parentId: a.parentId ?? null }];
  }
  if (name === "folders:rename") s.folders = s.folders.map((f) => (f._id === a.folderId ? { ...f, name: a.name.trim() } : f));
  if (name === "folders:remove") s.folders = s.folders.filter((f) => f._id !== a.folderId).map((f) => (f.parentId === a.folderId ? { ...f, parentId: null } : f));
  if (name === "folders:move") for (const id of a.formIds) if (a.folderId) s.at.set(id, a.folderId); else s.at.delete(id);
  version += 1;
  for (const f of listeners) f();
  return made;
}
