"use client";

import { useSeededQuery } from "@/lib/seed";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useMutation } from "convex/react";
import { useConfirmed } from "@/components/app/Reauth";
import {
  Archive,
  ArchiveRestore,
  Bookmark,
  Clock,
  Copy,
  Eye,
  Folder as FolderIcon,
  FolderInput,
  FolderPlus,
  LayoutGrid,
  Link2,
  List,
  Lock,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Share2,
  Trash2,
  Unlock,
} from "lucide-react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { Badge, Button, Checkbox, EmptyState, IconButton, Input, Modal, Select } from "@/components/ui";
import { useToast } from "@/components/ui/Toast";
import { ActionMenu, type MenuAction } from "./ActionMenu";
import { openItems, useContextMenu } from "@/components/ui/ContextMenu";
import type { MenuItem } from "@/components/ui/MenuList";
import { copyWithToast } from "@/lib/clipboard";
import { useRouter, useSearchParams } from "next/navigation";
import { CloseFormDialog } from "./dialogs/CloseFormDialog";
import { SaveTemplateDialog } from "./dialogs/SaveTemplateDialog";
import { ShareDialog } from "./dialogs/ShareDialog";
import { CreateFormDialog } from "./CreateFormDialog";
import { FormCard, FormMark } from "./ds";
import { relativeTime } from "./bits";
import { PageSkeleton } from "./Skeleton";
import { useFirstLoad, useLastDefined } from "./useFirstLoad";
import { useNarrow } from "./useNarrow";
import { FolderList, FolderPicker } from "./forms/FolderList";
import { DeleteFolderDialog, FolderNameDialog, MoveDialog, useMoveForms } from "./forms/FolderDialogs";
import { pathOf, startDrag, type Folder, type Place } from "./forms/folders";
import { FIRST_FORMS, FORMS_PAGE } from "@/lib/formsPage";

/**
 * The forms list, the archive, and the bin.
 *
 * Deleting is never immediate: a form sits in Deleted for sixty days with its
 * responses, and the row says how long is left. "Delete forever" is the only
 * thing here that cannot be undone, and it asks first.
 */
type Filter = "all" | "draft" | "published" | "closed" | "archived" | "deleted" | "shared";
type Sort = "updated" | "responses" | "title" | "completion";
type Row = NonNullable<ReturnType<typeof useFormsList>>["forms"][number];

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "Any status" },
  { value: "draft", label: "Drafts" },
  { value: "published", label: "Published" },
  { value: "closed", label: "Closed" },
  { value: "archived", label: "Archived" },
  { value: "deleted", label: "Deleted" },
  { value: "shared", label: "Shared with you" },
];

const ROLE_WORD: Record<string, string> = { editor: "Editor", commenter: "Commenter", viewer: "Viewer" };

const SORTS = [
  { value: "updated", label: "Last updated" },
  { value: "responses", label: "Most responses" },
  { value: "title", label: "Name A–Z" },
  { value: "completion", label: "Completion rate" },
];

const EMPTY: Record<Filter, { title: string; description: string }> = {
  all: { title: "No forms yet", description: "Your first form is waiting to be created." },
  draft: { title: "No drafts", description: "Everything you have started is published or closed." },
  published: { title: "Nothing is collecting", description: "Publish a draft and it shows up here." },
  closed: { title: "Nothing is closed", description: "Close a form to stop answers and keep what came in." },
  archived: { title: "The archive is empty", description: "Archive a form to put it away without deleting it." },
  deleted: { title: "Nothing deleted", description: "Deleted forms wait here for 60 days before they go for good." },
  shared: { title: "Nothing shared with you", description: "Forms other people add you to appear here." },
};

function useFormsList(filter: Filter, sort: Sort, limit: number, term: string, place: Place) {
  // In FIRST_FORMS' order, so the server's first-paint copy is found (lib/seedKey.ts).
  return useSeededQuery(api.forms.list, {
    filter,
    sort,
    limit,
    ...(term ? { search: term } : {}),
    ...(place === "all" ? {} : { folder: place }),
  });
}

/** Follows a value once it has been still for a moment, so typing asks once and not at every letter. */
function useSettled<T>(value: T, ms = 200) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const t = window.setTimeout(() => setSettled(value), ms);
    return () => window.clearTimeout(t);
  }, [value, ms]);
  return settled;
}

function markFor(status: string) {
  if (status === "published") return "var(--blue-200)";
  if (status === "draft") return "var(--yellow-200)";
  if (status === "archived") return "var(--neutral-150)";
  return "var(--mint-200)";
}

function statusBadge(status: string) {
  if (status === "published") return <Badge tone="success">Published</Badge>;
  if (status === "closed") return <Badge tone="neutral">Closed</Badge>;
  if (status === "archived") return <Badge tone="neutral">Archived</Badge>;
  return <Badge tone="draft">Draft</Badge>;
}

/** "Closes 3 Oct" on the chip; the tip says the whole of it. */
function schedule(f: Row) {
  if (f.status !== "published" || (!f.closesAt && !f.closesAfter)) return null;
  const bits: string[] = [];
  if (f.closesAt) {
    bits.push(
      `Closes ${new Date(f.closesAt).toLocaleString("en-US", { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" })}`,
    );
  }
  if (f.closesAfter) {
    const left = Math.max(0, f.closesAfter - f.responses);
    bits.push(`${f.closesAt ? "or" : "Closes"} after ${f.closesAfter.toLocaleString()} responses, ${left.toLocaleString()} to go`);
  }
  return {
    chip: f.closesAt
      ? `Closes ${new Date(f.closesAt).toLocaleDateString("en-US", { day: "numeric", month: "short" })}`
      : `Closes at ${f.closesAfter!.toLocaleString()}`,
    tip: bits.join(", "),
  };
}

export function FormsList() {
  const toast = useToast();
  const [filter, setFilter] = useState<Filter>("all");
  const [term, setTerm] = useState("");
  const [sort, setSort] = useState<Sort>("updated");
  const [view, setView] = useState<"list" | "grid">("list");
  const [share, setShare] = useState<Id<"forms"> | null>(null);
  const [template, setTemplate] = useState<Row | null>(null);
  const [closing, setClosing] = useState<Row | null>(null);
  const [trash, setTrash] = useState<Row | null>(null);
  const [purgeOne, setPurgeOne] = useState<Row | null>(null);
  const [purgeAll, setPurgeAll] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const menu = useContextMenu();
  const router = useRouter();

  // The open folder is in the address, so coming back from a form comes back to it.
  const asked = useSearchParams().get("folder");
  const place = (asked || "all") as Place;
  const [limit, setLimit] = useState<number>(FIRST_FORMS.limit);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [naming, setNaming] = useState<{ folder?: Folder; parent?: Folder } | null>(null);
  const [dropping, setDropping] = useState<Folder | null>(null);
  const [moving, setMoving] = useState<Row[] | null>(null);
  const [archiving, setArchiving] = useState<Row[] | null>(null);
  const move = useMoveForms();
  const narrow = useNarrow(1080);

  const search = useSettled(term.trim());
  const fresh = useFormsList(filter, sort, limit, search, place);
  // While another part of the list is on its way, the last one stays.
  const data = useLastDefined(fresh);
  const softDelete = useMutation(api.forms.softDelete);
  const restore = useMutation(api.forms.restore);
  const purge = useConfirmed(useMutation(api.forms.purge));
  const duplicate = useMutation(api.forms.duplicate);
  const archive = useMutation(api.forms.archive);

  const loaded = useFirstLoad(data);
  const counts = data?.counts;
  const inBin = filter === "deleted";

  const forms = data?.forms ?? [];
  const folders = data?.folders ?? [];
  const hasFolders = folders.length > 0;
  const mayOrganize = !!data?.canOrganize;
  // Filing is for the company's own forms: not the bin's, nor ones shared from elsewhere.
  const filing = mayOrganize && !inBin && filter !== "shared";
  const picking = filing && (hasFolders || (counts?.all ?? 0) > 1);
  const chosen = picking ? forms.filter((f) => picked.has(f._id)) : [];
  const allPicked = forms.length > 0 && chosen.length === forms.length;

  /** Any change to what is listed starts it again from the top, with nothing ticked. */
  function restart() {
    setLimit(FIRST_FORMS.limit);
    setPicked(new Set());
  }
  function show(next: Filter) {
    setFilter(next);
    restart();
  }
  function openPlace(next: Place) {
    const url = new URL(window.location.href);
    if (next === "all") url.searchParams.delete("folder");
    else url.searchParams.set("folder", next);
    window.history.replaceState(null, "", url);
    if (inBin || filter === "shared") setFilter("all");
    setTerm("");
    restart();
  }
  const toggle = (id: string) =>
    setPicked((was) => {
      const next = new Set(was);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const dropOn = async (ids: Id<"forms">[], folderId: Id<"formFolders"> | null) => {
    if (await move(ids, folderId, folderId ? pathOf(folders, folderId) : "")) setPicked(new Set());
  };

  // The rest of a long list, as its end comes near.
  const end = useRef<HTMLDivElement | null>(null);
  const more = !!fresh?.more;
  useEffect(() => {
    const el = end.current;
    if (!el || !more) return;
    const seen = new IntersectionObserver((hits) => hits.some((h) => h.isIntersecting) && setLimit((n) => n + FORMS_PAGE), { rootMargin: "400px" });
    seen.observe(el);
    return () => seen.disconnect();
  }, [more, limit]);


  async function dup(f: Row) {
    await duplicate({ formId: f._id });
    toast("Duplicated", { detail: `${f.title} (copy) is a draft` });
  }

  async function toggleArchive(f: Row) {
    const putAway = f.status !== "archived";
    await archive({ formId: f._id, archived: putAway });
    toast(putAway ? "Archived" : "Restored to drafts", { detail: f.title });
  }

  async function restoreForm(f: Row) {
    await restore({ formId: f._id });
    toast("Restored", { detail: `${f.title} is back in your drafts` });
  }

  // The "More actions" menu: the same items lead the row's right-click menu's second half.
  const moreFor = (f: Row): MenuAction[] => [
    ...(filing
      ? [{ label: "Move to folder…", icon: <FolderInput size={16} strokeWidth={1.8} aria-hidden />, onSelect: () => setMoving([f]) }]
      : []),
    { label: "Duplicate", icon: <Copy size={16} strokeWidth={1.8} aria-hidden />, onSelect: () => dup(f) },
    {
      label: "Save as template",
      icon: <Bookmark size={16} strokeWidth={1.8} aria-hidden />,
      onSelect: () => setTemplate(f),
    },
    ...(f.status === "published" || f.status === "closed"
      ? [
          {
            label: f.status === "closed" ? "Reopen" : "Close",
            icon:
              f.status === "closed" ? (
                <Unlock size={16} strokeWidth={1.8} aria-hidden />
              ) : (
                <Lock size={16} strokeWidth={1.8} aria-hidden />
              ),
            onSelect: () => setClosing(f),
          },
        ]
      : []),
    {
      label: f.status === "archived" ? "Restore from archive" : "Archive",
      icon:
        f.status === "archived" ? (
          <ArchiveRestore size={16} strokeWidth={1.8} aria-hidden />
        ) : (
          <Archive size={16} strokeWidth={1.8} aria-hidden />
        ),
      onSelect: () => toggleArchive(f),
    },
    {
      label: "Move to Deleted",
      icon: <Trash2 size={16} strokeWidth={1.8} aria-hidden />,
      tone: "danger",
      divide: true,
      onSelect: () => setTrash(f),
    },
  ];

  // Everything the row's buttons do, as its right-click menu.
  const menuFor = (f: Row) => {
    const href = `/app/forms/${f._id}`;
    const preview: MenuItem = {
      label: "Preview",
      icon: <Eye size={16} strokeWidth={1.8} aria-hidden />,
      onSelect: () => router.push(`${href}?open=preview`),
    };
    if (inBin)
      return menu(
        () => [
          { label: "Restore", icon: <RotateCcw size={16} strokeWidth={1.8} aria-hidden />, onSelect: () => restoreForm(f) },
          {
            label: "Delete forever",
            icon: <Trash2 size={16} strokeWidth={1.8} aria-hidden />,
            tone: "danger",
            divide: true,
            onSelect: () => setPurgeOne(f),
          },
        ],
        { label: `Actions for ${f.title}`, title: f.title },
      );
    return menu(
      () => [
        ...openItems(href, () => router.push(href), f.sharedAs && f.sharedAs.role !== "editor" ? "Open" : "Edit"),
        preview,
        !f.sharedAs && { label: "Share", icon: <Share2 size={16} strokeWidth={1.8} aria-hidden />, onSelect: () => setShare(f._id) },
        !f.sharedAs &&
          (f.status === "published" || f.status === "closed") && {
            label: "Copy form link",
            icon: <Link2 size={16} strokeWidth={1.8} aria-hidden />,
            onSelect: () => copyWithToast(f.url, "Link copied", toast),
          },
        ...(f.sharedAs ? [] : moreFor(f).map((a, i) => (i === 0 ? { ...a, divide: true } : a))),
      ],
      { label: `Actions for ${f.title}`, title: f.title },
    );
  };

  const actionsFor = (f: Row) =>
    f.sharedAs ? (
      // Someone else's form: open it, or preview it. Sharing, closing and
      // deleting are its owner's.
      <>
        <Link href={`/app/forms/${f._id}`} tabIndex={-1}>
          <IconButton tip label={f.sharedAs.role === "editor" ? "Edit" : "Open"}>
            <Pencil size={16} strokeWidth={1.8} aria-hidden />
          </IconButton>
        </Link>
        <Link href={`/app/forms/${f._id}?open=preview`} tabIndex={-1}>
          <IconButton tip label="Preview">
            <Eye size={16} strokeWidth={1.8} aria-hidden />
          </IconButton>
        </Link>
      </>
    ) : inBin ? (
      <>
        <IconButton tip label="Restore" onClick={() => restoreForm(f)}>
          <RotateCcw size={16} strokeWidth={1.8} aria-hidden />
        </IconButton>
        <IconButton tip label="Delete forever" tone="danger" onClick={() => setPurgeOne(f)}>
          <Trash2 size={16} strokeWidth={1.8} aria-hidden />
        </IconButton>
      </>
    ) : (
      <>
        <Link href={`/app/forms/${f._id}`} tabIndex={-1}>
          <IconButton tip label="Edit">
            <Pencil size={16} strokeWidth={1.8} aria-hidden />
          </IconButton>
        </Link>
        <Link href={`/app/forms/${f._id}?open=preview`} tabIndex={-1}>
          <IconButton tip label="Preview">
            <Eye size={16} strokeWidth={1.8} aria-hidden />
          </IconButton>
        </Link>
        <IconButton tip label="Share" onClick={() => setShare(f._id)}>
          <Share2 size={16} strokeWidth={1.8} aria-hidden />
        </IconButton>
        <ActionMenu label="More actions" actions={moreFor(f)} />
      </>
    );

  if (!loaded) return <PageSkeleton kind="list" />;

  // A folder from an old link that has gone shows every form (forms.list).
  const inFolder = !!data && data.folder !== "all" && !inBin && filter !== "shared";
  const rail = {
    folders,
    unfiled: data?.unfiled ?? 0,
    // A folder counts the ones inside it, so the top level is all of them.
    total: folders.filter((f) => !f.parentId).reduce((n, f) => n + f.count, data?.unfiled ?? 0),
    place: inBin || filter === "shared" || search ? null : ((data?.folder ?? "all") as Place),
    canOrganize: mayOrganize,
    onOpen: openPlace,
    onNew: (parent?: Folder) => setNaming({ parent }),
    onRename: (folder: Folder) => setNaming({ folder }),
    onDelete: setDropping,
    onDrop: (ids: Id<"forms">[], folderId: Id<"formFolders"> | null) => void dropOn(ids, folderId),
  };

  return (
    <>
      <div className="lf-toolbar-panel">
        <div className="lf-filterset">
          <span className="lf-filterset-title" id="lf-forms-status">
            Status
          </span>
          <div className="lf-filters" role="group" aria-labelledby="lf-forms-status">
            {FILTERS.filter((f) => f.value !== "shared" || filter === "shared" || (counts?.shared ?? 0) > 0).map((f) => (
              <button
                key={f.value}
                type="button"
                className="lf-filter"
                aria-pressed={filter === f.value}
                onClick={() => show(f.value)}
              >
                {f.label}
                {counts && counts[f.value] > 0 && <span className="lf-filter-count">{counts[f.value]}</span>}
              </button>
            ))}
          </div>
        </div>

        <span className="lf-section-spacer" />

        <Input
          value={term}
          onChange={(e) => {
            setTerm(e.target.value);
            restart();
          }}
          placeholder="Search forms"
          aria-label="Search forms"
          icon={<Search size={17} strokeWidth={1.8} aria-hidden />}
          wrapStyle={{ width: 240 }}
        />

        <div className="lf-toolbar-sort">
          <Select value={sort} onChange={(next) => {
              setSort(next as Sort);
              restart();
            }} options={SORTS} ariaLabel="Sort forms" />
        </div>

        <div className="lf-viewtoggle" role="group" aria-label="How to show the forms">
          <button type="button" aria-pressed={view === "list"} aria-label="As a list" onClick={() => setView("list")}>
            <List size={17} strokeWidth={1.8} aria-hidden />
          </button>
          <button type="button" aria-pressed={view === "grid"} aria-label="As cards" onClick={() => setView("grid")}>
            <LayoutGrid size={17} strokeWidth={1.8} aria-hidden />
          </button>
        </div>

        {mayOrganize && !hasFolders && (
          <IconButton tip label="New folder" onClick={() => setNaming({})}>
            <FolderPlus size={17} strokeWidth={1.8} aria-hidden />
          </IconButton>
        )}

        <Button iconLeft={<Plus size={16} strokeWidth={1.8} aria-hidden />} onClick={() => setCreateOpen(true)} data-ask-spot="forms.create">
          Create form
        </Button>
      </div>

      {inBin && (
        <div className="lf-panel" data-pad="tight">
          <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
            <Trash2 size={18} strokeWidth={1.8} aria-hidden />
            <span style={{ flex: 1, minWidth: 220 }}>
              <span style={{ display: "block", fontSize: 15, fontWeight: 500 }}>
                {counts?.deleted
                  ? counts.deleted === 1
                    ? "1 deleted form"
                    : `${counts.deleted} deleted forms`
                  : "Nothing deleted"}
              </span>
              <span className="lf-proprow-hint" style={{ display: "block", fontSize: 13.5 }}>
                Forms here are kept for 60 days with their responses, then deleted automatically.
                Restoring puts a form back in your drafts.
              </span>
            </span>
            {!!counts?.deleted && data?.owns && (
              <Button
                variant="destructive"
                iconLeft={<Trash2 size={16} strokeWidth={1.8} aria-hidden />}
                onClick={() => setPurgeAll(true)}
              >
                Empty the bin
              </Button>
            )}
          </div>
        </div>
      )}

      {hasFolders && narrow && <FolderPicker {...rail} />}
      <div className="lf-forms" data-folders={(hasFolders && !narrow) || undefined}>
      {hasFolders && !narrow && <FolderList {...rail} />}
      <div className="lf-forms-list">
      {picking &&
        forms.length > 0 &&
        (chosen.length > 0 ? (
          <div className="lf-bulkbar" role="region" aria-label="Selected forms">
            <span style={{ flex: 1, minWidth: 120 }}>
              {chosen.length.toLocaleString()} {chosen.length === 1 ? "form" : "forms"} selected
            </span>
            {!allPicked && (
              <button type="button" className="lf-bulk-btn" onClick={() => setPicked(new Set(forms.map((f) => f._id)))}>
                Select all {forms.length} shown
              </button>
            )}
            <button type="button" className="lf-bulk-btn" onClick={() => setMoving(chosen)}>
              <FolderInput size={15} strokeWidth={1.8} aria-hidden />
              Move to folder
            </button>
            {chosen.some((f) => f.status !== "archived") && (
              <button type="button" className="lf-bulk-btn" onClick={() => setArchiving(chosen.filter((f) => f.status !== "archived"))}>
                <Archive size={15} strokeWidth={1.8} aria-hidden />
                Archive
              </button>
            )}
            <button type="button" className="lf-bulk-btn" data-tone="quiet" onClick={() => setPicked(new Set())}>
              Clear
            </button>
          </div>
        ) : null)}

      {data && forms.length === 0 ? (
        <div className="lf-panel">
          <EmptyState
            title={search ? `Nothing matches “${search}”` : inFolder ? "Nothing here yet" : EMPTY[filter].title}
            description={
              search
                ? "Try a shorter search, or another filter."
                : inFolder
                  ? filter === "all"
                    ? place === "none"
                      ? "Every form is in a folder."
                      : "Create a form here, or move some in from the list."
                    : "Nothing in this folder matches the filter."
                  : EMPTY[filter].description
            }
            action={
              !search && place !== "none" && (filter === "all" || filter === "draft") ? (
                <Button onClick={() => setCreateOpen(true)} iconLeft={<Plus size={16} strokeWidth={1.8} aria-hidden />}>
                  Create a form
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : view === "grid" ? (
        <div className="lf-grid" data-cols="cards">
          {forms.map((f) => (
            <FormCard
              key={f._id}
              href={`/app/forms/${f._id}`}
              title={f.title}
              description={f.description}
              status={statusBadge(f.status)}
              responses={f.responses}
              fields={f.questions}
              updated={
                inBin
                  ? `${f.daysLeft} days left`
                  : f.sharedAs
                    ? `${ROLE_WORD[f.sharedAs.role] ?? "Shared"} · ${f.sharedAs.owner}’s form`
                    : `edited ${relativeTime(f.updatedAt)}`
              }
              accent={markFor(f.status)}
              actions={actionsFor(f)}
              menu={menuFor(f)}
            />
          ))}
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {forms.map((f) => {
            const sched = schedule(f);
            return (
              <div
                key={f._id}
                className="lf-formrow"
                data-picked={picked.has(f._id) || undefined}
                draggable={(filing && hasFolders && !narrow) || undefined}
                onDragStart={
                  filing && hasFolders
                    ? (e) => startDrag(e, picked.has(f._id) ? chosen.map((c) => c._id) : [f._id])
                    : undefined
                }
                {...menuFor(f)}
              >
                {picking && <Checkbox label={`Select ${f.title}`} hideLabel checked={picked.has(f._id)} onChange={() => toggle(f._id)} />}
                <FormMark accent={markFor(f.status)} />

                <Link href={inBin ? "#" : `/app/forms/${f._id}`} className="lf-formrow-main" aria-disabled={inBin}>
                  <span className="lf-formrow-title">{f.title}</span>
                  <span className="lf-formrow-sub">
                    {f.folder && f.folder._id !== place && (
                      <span className="lf-formrow-folder">
                        <FolderIcon size={13} strokeWidth={1.8} aria-hidden />
                        {f.folder.name}
                      </span>
                    )}
                    {f.sharedAs
                      ? `${ROLE_WORD[f.sharedAs.role] ?? "Shared"} · ${f.sharedAs.owner}’s form`
                      : f.description || f.url}
                  </span>
                </Link>

                <div className="lf-formrow-figures">
                  <span className="lf-formrow-figure">
                    {f.questions}
                    <span>{f.questions === 1 ? "question" : "questions"}</span>
                  </span>
                  <span className="lf-formrow-figure">
                    {f.responses.toLocaleString()}
                    <span>{f.responses === 1 ? "response" : "responses"}</span>
                  </span>
                  <span className="lf-formrow-figure">
                    {f.completionRate}%<span>completion</span>
                  </span>
                  <span className="lf-formrow-figure" data-wide="true">
                    {relativeTime(f.updatedAt)}
                    <span>last updated</span>
                  </span>
                  {inBin && f.daysLeft !== null && (
                    <span className="lf-chip" style={{ background: "var(--red-100)" }}>
                      <Clock size={13} strokeWidth={1.8} aria-hidden style={{ marginRight: 6, verticalAlign: -2 }} />
                      Deleted {relativeTime(f.deletedAt ?? f.updatedAt)} · {f.daysLeft} {f.daysLeft === 1 ? "day" : "days"} left
                    </span>
                  )}
                  {sched && (
                    <span className="lf-chip" style={{ background: "var(--yellow-100)" }} data-tip={sched.tip} tabIndex={0}>
                      <Clock size={13} strokeWidth={1.8} aria-hidden style={{ marginRight: 6, verticalAlign: -2 }} />
                      {sched.chip}
                    </span>
                  )}
                </div>

                {statusBadge(f.status)}

                <div className="lf-formrow-actions">{actionsFor(f)}</div>
              </div>
            );
          })}
        </div>
      )}

      {data && forms.length > 0 && (data.more || forms.length > FORMS_PAGE) && (
        <div className="lf-forms-more" ref={end}>
          <span aria-live="polite">
            {forms.length.toLocaleString()} of {data.total.toLocaleString()} forms
          </span>
          {data.more && (
            <Button variant="secondary" size="sm" disabled={!fresh} onClick={() => setLimit((n) => n + FORMS_PAGE)}>
              {fresh ? "Show more" : "Loading…"}
            </Button>
          )}
        </div>
      )}
      </div>
      </div>

      {share && <ShareDialog formId={share} onClose={() => setShare(null)} />}
      {createOpen && <CreateFormDialog onClose={() => setCreateOpen(false)} folder={inFolder && place !== "none" ? folders.find((f) => f._id === place) : undefined} />}
      {naming && (
        <FolderNameDialog
          folder={naming.folder}
          parent={naming.parent}
          onClose={() => setNaming(null)}
          onMade={(id, name) => {
            openPlace(id);
            toast("Folder created", { detail: name });
          }}
        />
      )}
      {dropping && (
        <DeleteFolderDialog
          folder={dropping}
          folders={folders}
          onClose={() => setDropping(null)}
          onGone={() => place === dropping._id && openPlace("all")}
        />
      )}
      {moving && (
        <MoveDialog
          ids={moving.map((f) => f._id)}
          what={moving.length === 1 ? moving[0]!.title : `${moving.length.toLocaleString()} forms`}
          current={moving.length === 1 ? (moving[0]!.folder?._id ?? null) : undefined}
          folders={folders}
          onClose={() => setMoving(null)}
          onMoved={() => setPicked(new Set())}
        />
      )}
      {archiving && (
        <Modal
          title={`Archive ${archiving.length === 1 ? archiving[0]!.title : `${archiving.length.toLocaleString()} forms`}?`}
          description="Archived forms keep their responses, but their links stop working. Restoring one brings it back as a draft."
          onClose={() => setArchiving(null)}
          width={460}
          footer={
            <>
              <Button variant="secondary" onClick={() => setArchiving(null)}>
                Keep them
              </Button>
              <Button
                iconLeft={<Archive size={16} strokeWidth={1.8} aria-hidden />}
                onClick={async () => {
                  const these = archiving;
                  setArchiving(null);
                  setPicked(new Set());
                  const done = await Promise.allSettled(these.map((f) => archive({ formId: f._id, archived: true })));
                  const failed = done.filter((d) => d.status === "rejected").length;
                  if (failed) toast(`${failed} could not be archived`, { detail: "Try those again in a moment.", tone: "error" });
                  else toast("Archived", { detail: `${these.length.toLocaleString()} ${these.length === 1 ? "form" : "forms"}` });
                }}
              >
                Archive
              </Button>
            </>
          }
        >
          {null}
        </Modal>
      )}
      {template && (
        <SaveTemplateDialog
          formId={template._id}
          title={template.title}
          description={template.description}
          onClose={() => setTemplate(null)}
        />
      )}
      {closing && (
        <CloseFormDialog formId={closing._id} status={closing.status} onClose={() => setClosing(null)} />
      )}

      {trash && (
        <Modal
          title={`Delete ${trash.title}?`}
          description="It moves to Deleted with its responses, and is removed for good after 60 days. You can restore it any time before then."
          onClose={() => setTrash(null)}
          width={460}
          footer={
            <>
              <Button variant="secondary" onClick={() => setTrash(null)}>
                Keep it
              </Button>
              <Button
                iconLeft={<Trash2 size={16} strokeWidth={1.8} aria-hidden />}
                onClick={async () => {
                  const f = trash;
                  setTrash(null);
                  await softDelete({ formId: f._id });
                  toast("Moved to Deleted", { detail: `${f.title} stays there for 60 days` });
                }}
              >
                Move to Deleted
              </Button>
            </>
          }
        >
          {null}
        </Modal>
      )}

      {(purgeOne || purgeAll) && (
        <Modal
          title={purgeAll ? "Empty this company’s bin?" : `Delete ${purgeOne!.title} forever?`}
          description={
            purgeAll
              ? `${counts?.deleted ?? 0} ${counts?.deleted === 1 ? "form goes" : "forms go"}, with every response. This cannot be undone.`
              : `${purgeOne!.responses.toLocaleString()} ${purgeOne!.responses === 1 ? "response goes" : "responses go"} with it. This cannot be undone.`
          }
          onClose={() => {
            setPurgeOne(null);
            setPurgeAll(false);
          }}
          width={460}
          footer={
            <>
              <Button
                variant="secondary"
                onClick={() => {
                  setPurgeOne(null);
                  setPurgeAll(false);
                }}
              >
                Keep it
              </Button>
              <Button
                variant="destructive"
                iconLeft={<Trash2 size={16} strokeWidth={1.8} aria-hidden />}
                onClick={async () => {
                  const one = purgeOne;
                  setPurgeOne(null);
                  setPurgeAll(false);
                  await purge(one ? { formId: one._id } : { all: true });
                  toast(one ? `${one.title} is gone` : "The bin is empty", {
                    detail: "The responses went with it.",
                  });
                }}
              >
                {purgeAll ? "Delete them forever" : "Delete forever"}
              </Button>
            </>
          }
        >
          {null}
        </Modal>
      )}
    </>
  );
}
