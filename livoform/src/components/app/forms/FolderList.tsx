"use client";

import { useState, type ReactNode } from "react";
import { Files, FileText, Folder as FolderIcon, FolderPlus, Pencil, Trash2 } from "lucide-react";
import type { Id } from "../../../../convex/_generated/dataModel";
import { Button, Select } from "@/components/ui";
import { ActionMenu, type MenuAction } from "../ActionMenu";
import { droppedForms, isFormDrag, pathOf, type Folder, type Place } from "./folders";

type Props = {
  folders: Folder[];
  /** Null while the bin or shared forms are showing, which folders don't apply to. */
  place: Place | null;
  total: number;
  unfiled: number;
  canOrganize: boolean;
  onOpen: (place: Place) => void;
  onNew: (parent?: Folder) => void;
  onRename: (folder: Folder) => void;
  onDelete: (folder: Folder) => void;
  onDrop: (ids: Id<"forms">[], folderId: Id<"formFolders"> | null) => void;
};

const icon = (I: typeof FolderIcon) => <I size={16} strokeWidth={1.8} aria-hidden />;

function actionsFor(f: Folder, p: Props): MenuAction[] {
  return [
    ...(f.parentId ? [] : [{ label: "New folder inside", icon: icon(FolderPlus), onSelect: () => p.onNew(f) }]),
    { label: "Rename", icon: icon(Pencil), onSelect: () => p.onRename(f) },
    { label: "Delete folder", icon: icon(Trash2), tone: "danger" as const, divide: true, onSelect: () => p.onDelete(f) },
  ];
}

function Item({
  mark,
  name,
  count,
  current,
  nested,
  onOpen,
  onDrop,
  children,
}: {
  mark: ReactNode;
  name: string;
  count: number;
  current: boolean;
  nested?: boolean;
  onOpen: () => void;
  /** Absent where forms can't be dropped. */
  onDrop?: (ids: Id<"forms">[]) => void;
  children?: ReactNode;
}) {
  const [over, setOver] = useState(false);
  return (
    <li
      className="lf-folder"
      data-nested={nested || undefined}
      data-current={current || undefined}
      data-over={over || undefined}
      onDragOver={(e) => {
        if (!onDrop || !isFormDrag(e)) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        setOver(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false);
      }}
      onDrop={(e) => {
        if (!onDrop || !isFormDrag(e)) return;
        e.preventDefault();
        setOver(false);
        const ids = droppedForms(e);
        if (ids.length) onDrop(ids);
      }}
    >
      <button type="button" className="lf-folder-open" aria-current={current || undefined} onClick={onOpen}>
        {mark}
        <span className="lf-folder-name" title={name}>
          {name}
        </span>
        <span className="lf-folder-count" aria-label={`${count.toLocaleString()} ${count === 1 ? "form" : "forms"}`}>
          {count.toLocaleString()}
        </span>
      </button>
      {children}
    </li>
  );
}

/** The company's folders beside its forms: open one, or drop forms on it. */
export function FolderList(p: Props) {
  return (
    <nav className="lf-folders" aria-label="Folders">
      <ul>
        <Item mark={icon(Files)} name="All forms" count={p.total} current={p.place === "all"} onOpen={() => p.onOpen("all")} />
        {p.folders.map((f) => (
          <Item
            key={f._id}
            mark={icon(FolderIcon)}
            name={f.name}
            count={f.count}
            nested={!!f.parentId}
            current={p.place === f._id}
            onOpen={() => p.onOpen(f._id)}
            onDrop={p.canOrganize ? (ids) => p.onDrop(ids, f._id) : undefined}
          >
            {p.canOrganize && <ActionMenu label={`Actions for the folder ${f.name}`} actions={actionsFor(f, p)} />}
          </Item>
        ))}
        <Item
          mark={icon(FileText)}
          name="Not in a folder"
          count={p.unfiled}
          current={p.place === "none"}
          onOpen={() => p.onOpen("none")}
          onDrop={p.canOrganize ? (ids) => p.onDrop(ids, null) : undefined}
        />
      </ul>
      {p.canOrganize && (
        <Button variant="ghost" size="sm" iconLeft={icon(FolderPlus)} onClick={() => p.onNew()}>
          New folder
        </Button>
      )}
    </nav>
  );
}

/** The same folders as one dropdown, where there is no room beside the forms. */
export function FolderPicker(p: Props) {
  const open = p.folders.find((f) => f._id === p.place);
  return (
    <div className="lf-folderbar">
      <Select
        value={p.place ?? ""}
        placeholder="Folders"
        ariaLabel="Folder"
        onChange={(v) => p.onOpen(v as Place)}
        options={[
          { value: "all", label: `All forms (${p.total.toLocaleString()})` },
          ...p.folders.map((f) => ({ value: f._id as string, label: `${pathOf(p.folders, f._id)} (${f.count.toLocaleString()})` })),
          { value: "none", label: `Not in a folder (${p.unfiled.toLocaleString()})` },
        ]}
      />
      {p.canOrganize && (
        <ActionMenu
          label="Folder actions"
          actions={[
            { label: "New folder", icon: icon(FolderPlus), onSelect: () => p.onNew() },
            ...(open ? actionsFor(open, p).map((a, i) => (i === 0 ? { ...a, divide: true } : a)) : []),
          ]}
        />
      )}
    </div>
  );
}
