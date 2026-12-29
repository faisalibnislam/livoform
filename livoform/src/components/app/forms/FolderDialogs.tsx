"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import { FileText, Folder as FolderIcon, FolderPlus, Trash2 } from "lucide-react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { Button, Field, Input, Modal } from "@/components/ui";
import { useToast } from "@/components/ui/Toast";
import { inTurns, pathOf, saidWhy, type Folder } from "./folders";

/** Puts forms in a folder or in none, and says so. False when it did not work. */
export function useMoveForms() {
  const move = useMutation(api.folders.move);
  const toast = useToast();
  return async (ids: Id<"forms">[], folderId: Id<"formFolders"> | null, where: string) => {
    try {
      for (const formIds of inTurns(ids)) await move({ formIds, folderId });
      const n = `${ids.length.toLocaleString()} ${ids.length === 1 ? "form" : "forms"}`;
      toast(folderId ? `Moved to ${where}` : "Taken out of their folder", { detail: n });
      return true;
    } catch (e) {
      toast("Livoform could not move them", { detail: saidWhy(e, "Try again in a moment."), tone: "error" });
      return false;
    }
  };
}

/** Naming a new folder, or renaming one. */
export function FolderNameDialog({
  folder,
  parent,
  onClose,
  onMade,
}: {
  folder?: Folder;
  parent?: Folder;
  onClose: () => void;
  onMade?: (id: Id<"formFolders">, name: string) => void;
}) {
  const create = useMutation(api.folders.create);
  const rename = useMutation(api.folders.rename);
  const [name, setName] = useState(folder?.name ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function save() {
    if (busy) return;
    if (!name.trim()) return setError("Give the folder a name.");
    setBusy(true);
    try {
      if (folder) await rename({ folderId: folder._id, name });
      else onMade?.(await create({ name, parentId: parent?._id }), name.trim());
      onClose();
    } catch (e) {
      setError(saidWhy(e, "Livoform could not save the folder. Try again in a moment."));
      setBusy(false);
    }
  }

  return (
    <Modal
      title={folder ? "Rename folder" : parent ? `New folder in ${parent.name}` : "New folder"}
      onClose={onClose}
      width={440}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} disabled={busy}>
            {folder ? "Save" : "Create folder"}
          </Button>
        </>
      }
    >
      <Field label="Folder name" error={error || undefined}>
        <Input
          autoFocus
          value={name}
          maxLength={60}
          placeholder="A client, a team or a project"
          invalid={!!error}
          onChange={(e) => {
            setName(e.target.value);
            setError("");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") void save();
          }}
        />
      </Field>
    </Modal>
  );
}

export function DeleteFolderDialog({ folder, folders, onClose, onGone }: { folder: Folder; folders: Folder[]; onClose: () => void; onGone: () => void }) {
  const remove = useMutation(api.folders.remove);
  const toast = useToast();
  const inner = folders.filter((f) => f.parentId === folder._id).length;
  return (
    <Modal
      title={`Delete the folder ${folder.name}?`}
      description={`No forms are deleted. The ones in it go to “Not in a folder”${inner ? `, and the ${inner === 1 ? "folder" : `${inner} folders`} inside it ${inner === 1 ? "moves" : "move"} up with ${inner === 1 ? "its" : "their"} forms` : ""}.`}
      onClose={onClose}
      width={460}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Keep it
          </Button>
          <Button
            iconLeft={<Trash2 size={16} strokeWidth={1.8} aria-hidden />}
            onClick={async () => {
              onClose();
              try {
                await remove({ folderId: folder._id });
                onGone();
                toast("Folder deleted", { detail: `Every form in ${folder.name} is still here` });
              } catch (e) {
                toast("Livoform could not delete the folder", { detail: saidWhy(e, "Try again in a moment."), tone: "error" });
              }
            }}
          >
            Delete folder
          </Button>
        </>
      }
    >
      {null}
    </Modal>
  );
}

/** Choosing where forms go. A folder can be made on the way. */
export function MoveDialog({
  ids,
  what,
  current,
  folders,
  onClose,
  onMoved,
}: {
  ids: Id<"forms">[];
  /** "Client Onboarding", or "12 forms". */
  what: string;
  /** Where a single form is now. */
  current?: Id<"formFolders"> | null;
  folders: Folder[];
  onClose: () => void;
  onMoved: () => void;
}) {
  const move = useMoveForms();
  const [to, setTo] = useState<Id<"formFolders"> | null | undefined>(current);
  const [making, setMaking] = useState(folders.length === 0);
  const [busy, setBusy] = useState(false);

  async function go(folderId: Id<"formFolders"> | null, where: string) {
    setBusy(true);
    if (await move(ids, folderId, where)) {
      onMoved();
      onClose();
    } else setBusy(false);
  }

  if (making)
    return (
      <FolderNameDialog
        // With no folders yet there is nothing to go back to choosing between.
        onClose={() => (folders.length ? setMaking(false) : onClose())}
        onMade={(id, name) => void go(id, name)}
      />
    );

  const choices = [
    ...folders.map((f) => ({ id: f._id as Id<"formFolders"> | null, name: f.name, nested: !!f.parentId, icon: FolderIcon })),
    { id: null, name: "Not in a folder", nested: false, icon: FileText },
  ];
  return (
    <Modal
      title={`Move ${what}`}
      onClose={onClose}
      width={460}
      footer={
        <>
          <Button variant="ghost" iconLeft={<FolderPlus size={16} strokeWidth={1.8} aria-hidden />} onClick={() => setMaking(true)} style={{ marginRight: "auto" }}>
            New folder
          </Button>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={busy || to === undefined || to === current} onClick={() => void go(to ?? null, to ? pathOf(folders, to) : "")}>
            Move
          </Button>
        </>
      }
    >
      <div className="lf-moveto" role="radiogroup" aria-label="Folder">
        {choices.map((c) => (
          <label key={c.id ?? "none"} className="lf-moveto-row" data-nested={c.nested || undefined}>
            <input type="radio" name="lf-moveto" checked={to === c.id} onChange={() => setTo(c.id)} />
            <c.icon size={16} strokeWidth={1.8} aria-hidden />
            <span>{c.name}</span>
            {current !== undefined && current === c.id && <small>It is here now</small>}
          </label>
        ))}
      </div>
    </Modal>
  );
}
