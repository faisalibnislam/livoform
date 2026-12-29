import { ConvexError } from "convex/values";
import type { Id } from "../../../../convex/_generated/dataModel";

export type Folder = { _id: Id<"formFolders">; name: string; parentId: Id<"formFolders"> | null; count: number };
/** What the Forms page is showing: everything, forms in no folder, or one folder. */
export type Place = "all" | "none" | Id<"formFolders">;

/** The server moves this many at once (convex/folders.ts). */
const MOVE_AT_ONCE = 200;
const DRAG_TYPE = "application/x-livoform-forms";

export const inTurns = <T,>(ids: T[]) =>
  Array.from({ length: Math.ceil(ids.length / MOVE_AT_ONCE) }, (_, i) => ids.slice(i * MOVE_AT_ONCE, (i + 1) * MOVE_AT_ONCE));

/** "Acme / Hiring": a folder inside another says both. */
export function pathOf(folders: Folder[], id: Id<"formFolders">) {
  const f = folders.find((x) => x._id === id);
  const parent = f?.parentId ? folders.find((x) => x._id === f.parentId) : undefined;
  return f ? (parent ? `${parent.name} / ${f.name}` : f.name) : "";
}

export function startDrag(e: React.DragEvent, ids: Id<"forms">[]) {
  e.dataTransfer.setData(DRAG_TYPE, JSON.stringify(ids));
  e.dataTransfer.effectAllowed = "move";
}
export const isFormDrag = (e: React.DragEvent) => e.dataTransfer.types.includes(DRAG_TYPE);
export function droppedForms(e: React.DragEvent): Id<"forms">[] {
  try {
    const ids: unknown = JSON.parse(e.dataTransfer.getData(DRAG_TYPE));
    return Array.isArray(ids) ? ids.filter((x): x is Id<"forms"> => typeof x === "string") : [];
  } catch {
    return [];
  }
}

/** The server's own words when it wrote some for the person. */
export const saidWhy = (e: unknown, otherwise: string) => (e instanceof ConvexError && typeof e.data === "string" ? e.data : otherwise);
