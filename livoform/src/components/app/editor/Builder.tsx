"use client";

import { DialogBox } from "@/components/ui/DialogBox";
import { conditionsOf } from "../../../../convex/model/logicEval";
import { useSeededQuery } from "@/lib/seed";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { UNDO_EVENT } from "./UndoRedo";
import type { DragEvent, PointerEvent, KeyboardEvent as ReactKeyboardEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import {
  Asterisk,
  ChevronDown,
  ChevronUp,
  Copy,
  Eye,
  GitBranch,
  GripVertical,
  Lock,
  MessageSquare,
  Plus,
  Replace,
  Rows3,
  Search,
  Settings2,
  Trash2,
} from "lucide-react";
import { api } from "../../../../convex/_generated/api";
import type { Doc, Id } from "../../../../convex/_generated/dataModel";
import { Button, IconButton, Input, Modal, Portal } from "@/components/ui";
import { useToast } from "@/components/ui/Toast";
import { useContextMenu } from "@/components/ui/ContextMenu";
import { DraftInput, DraftTextarea } from "./Draft";
import { FieldIcon } from "./FieldIcon";
import { FieldPicker } from "./FieldPicker";
import { ContentSettings, FieldSettings, NothingSelected, PageSettings } from "./Inspector";
import { QuestionPreview } from "./QuestionPreview";
import { CONTENT_TYPES, DEFAULT_ROWS, FIELD_GROUPS, PAID_TYPES, defaultTitle, fieldType, matchFieldTypes } from "./fieldTypes";
import { ProChip } from "@/components/plan/UpgradeSheet";
import { openUpgrade, usePlan } from "@/components/plan/usePlan";
import { openComments, setCurrentBlock, usePresence } from "./collab";
import { tracked } from "./saveStatus";
import { openPreview } from "./previewBus";
import { PageSkeleton } from "../Skeleton";
import { useNarrow } from "../useNarrow";
import { useVisibleViewport } from "@/lib/viewport";

/**
 * The builder: field library, canvas, inspector.
 *
 * Questions and page breaks are one ordered list, because that is what the
 * canvas shows. Reordering sends the whole new order in one mutation rather
 * than a pair of swaps, so a dropped card never lands twice.
 *
 * Dragging, of which there are two kinds: a field type dragged in from the
 * library, and a block dragged to a new place. Both land either on an insert
 * point between two blocks or on a card, whose top or bottom half says
 * whether the drop goes before or after it - a line shows which.
 *
 * A card is ALWAYS `draggable`, and `onCardPointerDown` decides whether the
 * press that began may start a drag. Do not go back to setting `draggable`
 * from state on mousedown - the browser reads the attribute before that state
 * lands, and the drag never starts. Every drag also writes something into
 * `dataTransfer`, because Firefox refuses to begin one that carries nothing.
 */

/* A press that lands on one of these is that control's, not the card's:
   without this, selecting the text in a page name starts a drag instead. */
const CONTROLS =
  "input, textarea, select, button, a, [contenteditable], [role='button'], [role='menuitem'], [role='switch']";

/** What a drag is carrying. */
type Payload = { kind: "block"; id: string } | { kind: "new"; type: string };

type Block = Doc<"blocks">;

/** How long a deleted question can be brought back: as long as its toast shows. */
const UNDO_MS = 7000;

/** A page, as the rail lists it: a run of blocks that starts at a break. */
type Run = {
  /** The page break that opens it; null for the questions before the first. */
  id: Id<"blocks"> | null;
  title: string;
  /** The block the rail jumps to. */
  anchor: Id<"blocks">;
  count: number;
  ids: Id<"blocks">[];
};

function pageRuns(blocks: Block[]): Run[] {
  const runs: Run[] = [];
  for (const b of blocks) {
    if (b.kind === "pagebreak" || runs.length === 0) {
      const isBreak = b.kind === "pagebreak";
      runs.push({
        id: isBreak ? b._id : null,
        title: isBreak ? b.pageName || "Untitled page" : "First page",
        anchor: b._id,
        count: isBreak ? 0 : 1,
        ids: [b._id],
      });
    } else {
      runs[runs.length - 1]!.count++;
      runs[runs.length - 1]!.ids.push(b._id);
    }
  }
  return runs;
}

function scrollToBlock(id: string) {
  const el = document.getElementById(id === "welcome" ? "lf-welcome" : `blk-${id}`);
  if (!el) return;
  const top = el.getBoundingClientRect().top + window.scrollY - 96;
  window.scrollTo({
    top: Math.max(0, top),
    behavior: window.matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth",
  });
}

const MOD = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl";
const SHORTCUTS: [string, string][] = [
  ["↑ ↓", "Select the question above or below"],
  ["Alt+↑ Alt+↓", "Move it up or down"],
  [`${MOD}+D`, "Duplicate it"],
  ["Delete", "Delete it (Undo brings it back)"],
  [`${MOD}+Z`, "Undo the last change to questions, pages or logic"],
  [`${MOD}+Shift+Z`, "Redo it"],
  [`${MOD}+Enter`, "Add a question below it"],
  [`${MOD}+Shift+P`, "Preview the form"],
  ["Esc", "Select nothing"],
  ["?", "Show these"],
];

export function Builder({ formId }: { formId: Id<"forms"> }) {
  const toast = useToast();
  const menu = useContextMenu();
  const form = useSeededQuery(api.forms.get, { formId });
  const rules = useQuery(api.logic.list, { formId });
  const commentCounts = useQuery(api.comments.counts, { formId });
  const others = usePresence(formId);
  const onComment = (blockId: Id<"blocks">) => openComments(blockId);

  /* Who else is on which question, for the ring and the name on the card. */
  const presence: Record<string, { name: string; color: string }[]> = {};
  for (const p of others) {
    if (p.blockId) (presence[p.blockId] ??= []).push({ name: p.name, color: p.color });
  }

  const addBlock = useMutation(api.blocks.add);
  const updateBlock = useMutation(api.blocks.update);
  const removeBlock = useMutation(api.blocks.remove);
  const removePage = useMutation(api.blocks.removePage);
  const duplicateBlock = useMutation(api.blocks.duplicate);
  const duplicatePage = useMutation(api.blocks.duplicatePage);
  const reorder = useMutation(api.blocks.reorder);
  const updateForm = useMutation(api.forms.update);

  const [libTerm, setLibTerm] = useState("");
  const [selected, setSelected] = useState<Id<"blocks"> | null>(null);
  const [shortcuts, setShortcuts] = useState(false);
  /** On a phone, the selected question's settings open as a sheet over the canvas. */
  const [sheet, setSheet] = useState(false);
  const narrow = useNarrow(860);
  useVisibleViewport(narrow && sheet);
  /** Where the field picker will insert, when it is open. */
  const [pickerAt, setPickerAt] = useState<number | null>(null);
  const [pageDel, setPageDel] = useState<{ id: Id<"blocks">; title: string; count: number } | null>(
    null,
  );

  // Deleting a question waits out the toast's Undo before it reaches the
  // server, so undoing puts back the very same question: its id, its logic
  // rules and the answers already given to it. Until then it is only hidden.
  const [leaving, setLeaving] = useState<ReadonlySet<string>>(() => new Set());
  const pendingDeletes = useRef(new Map<string, number>());
  const removeRef = useRef(removeBlock);
  useEffect(() => {
    removeRef.current = removeBlock;
  });
  const blocks = useMemo(() => (form?.blocks ?? []).filter((b) => !leaving.has(b._id)), [form, leaving]);
  // Leaving the builder (or the page) sends any delete still waiting on Undo.
  useEffect(() => {
    const pending = pendingDeletes.current;
    const flush = () => {
      for (const [id, timer] of pending) {
        window.clearTimeout(timer);
        void removeRef.current({ blockId: id as Id<"blocks"> });
      }
      pending.clear();
    };
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, []);

  // Others see which question this person is on.
  useEffect(() => {
    setCurrentBlock(selected);
    return () => setCurrentBlock(null);
  }, [selected]);
  const active = blocks.find((b) => b._id === selected) ?? null;
  const library = matchFieldTypes(libTerm);

  /* What is in flight: a block being moved, or a field type from the library.
     A ref, because the drop handler runs from a browser event and cannot wait
     for a render to commit. */
  const payload = useRef<Payload | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const [overSlot, setOverSlot] = useState<number | null>(null);
  const [overCard, setOverCard] = useState<{ id: string; before: boolean } | null>(null);
  const [pageDrag, setPageDrag] = useState<number | null>(null);
  const [pageOver, setPageOver] = useState<number | null>(null);

  /* Armed by a press that may start a drag, and read synchronously inside
     onDragStart - state would not have landed by the time the browser asks. */
  const gripArm = useRef(false);

  function onCardPointerDown(e: PointerEvent<HTMLElement>) {
    gripArm.current = !(e.target as HTMLElement).closest(CONTROLS);
  }

  function onCardDragStart(e: DragEvent<HTMLElement>, id: string) {
    if (!gripArm.current) {
      e.preventDefault();
      return;
    }
    payload.current = { kind: "block", id };
    // Firefox refuses to begin a drag that carries no data at all.
    e.dataTransfer.setData("text/plain", id);
    e.dataTransfer.effectAllowed = "move";
    setDragging(id);
  }

  function onTileDragStart(e: DragEvent<HTMLElement>, type: string) {
    payload.current = { kind: "new", type };
    e.dataTransfer.setData("text/plain", `lf-field:${type}`);
    e.dataTransfer.effectAllowed = "copy";
    setDragging("new");
  }

  function onDragFinished() {
    payload.current = null;
    gripArm.current = false;
    setDragging(null);
    setOverSlot(null);
    setOverCard(null);
  }

  const plan = usePlan();

  /** After the selected block, or at the end. */
  const insertIndex = () => {
    if (!selected) return blocks.length;
    const i = blocks.findIndex((b) => b._id === selected);
    return i < 0 ? blocks.length : i + 1;
  };

  async function add(type: string, at?: number) {
    const meta = fieldType(type);
    const paid = PAID_TYPES[type];
    if (paid && !plan?.features[paid]) {
      openUpgrade({ feature: paid });
      return;
    }
    setPickerAt(null);
    if (CONTENT_TYPES.has(type)) {
      const content = await tracked(
        addBlock({
          formId,
          kind: "content",
          at: at ?? insertIndex(),
          type: type as Block["type"],
          title: defaultTitle(type),
          ...(type === "statement" ? { help: "Say what people should know before they carry on." } : {}),
        }),
      );
      if (content) setSelected(content);
      toast("Added", { detail: meta.label });
      return;
    }
    const id = await tracked(
      addBlock({
        formId,
        kind: "field",
        at: at ?? insertIndex(),
        // NPS is an opinion scale from 0 to 10 with its usual words at each end.
        type: (type === "nps" ? "scale" : type) as Block["type"],
        title: defaultTitle(type),
        options: meta.defaultOptions,
        ...(type === "nps"
          ? { scaleMin: 0, scaleMax: 10, nps: true, scaleLabels: { start: "Not likely", end: "Very likely" } }
          : meta.preview === "scale"
            ? { scaleMin: 1, scaleMax: 5 }
            : {}),
        ...(meta.preview === "rating" ? { scaleMax: 5 } : {}),
        ...(type === "matrix" ? { rows: DEFAULT_ROWS } : {}),
        ...(type === "hidden" ? { key: "source" } : {}),
      }),
    );
    if (id) setSelected(id);
    toast("Question added", { detail: meta.label });
  }

  async function addPage(at?: number) {
    const id = await tracked(
      addBlock({ formId, kind: "pagebreak", at, pageName: "New page" }),
    );
    if (id) setSelected(id);
    return id;
  }

  const order = () => blocks.map((b) => b._id);

  /* Every drop names a slot between two blocks - an insert point directly, or
     a card's top or bottom half - so where the block lands is never a guess. */
  async function dropAtSlot(slot: number) {
    const inFlight = payload.current;
    onDragFinished();
    if (!inFlight) return;

    if (inFlight.kind === "new") {
      await add(inFlight.type, slot);
      return;
    }

    const ids = order() as string[];
    const from = ids.indexOf(inFlight.id);
    if (from < 0) return;
    const rest = ids.filter((id) => id !== inFlight.id);
    // Removing the block first shifts every slot after it left by one.
    const to = from < slot ? slot - 1 : slot;
    if (to === from) return;
    rest.splice(to, 0, inFlight.id);
    setSelected(inFlight.id as Id<"blocks">);
    await tracked(reorder({ formId, ids: rest as Id<"blocks">[] }));
  }

  async function nudge(id: Id<"blocks">, dir: -1 | 1) {
    const ids = order();
    const i = ids.indexOf(id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j]!, ids[i]!];
    setSelected(id);
    await tracked(reorder({ formId, ids }));
  }

  async function movePage(from: number, to: number) {
    setPageDrag(null);
    setPageOver(null);
    const runs = pageRuns(blocks);
    const lead = runs.length && runs[0]!.id === null ? 1 : 0;
    if (from < lead || from >= runs.length) return;
    const dest = Math.min(Math.max(to, lead), runs.length - 1);
    if (dest === from) return;
    const [moved] = runs.splice(from, 1);
    runs.splice(dest, 0, moved!);
    await tracked(reorder({ formId, ids: runs.flatMap((r) => r.ids) }));
    toast("Pages reordered");
  }

  async function confirmPageDelete() {
    if (!pageDel) return;
    const { id } = pageDel;
    setPageDel(null);
    const run = pageRuns(blocks).find((r) => r.id === id);
    if (run && selected && run.ids.includes(selected)) setSelected(null);
    const questions = await tracked(removePage({ blockId: id }));
    toast("Page deleted", {
      detail: (questions ?? pageDel.count) > 0 ? "Its questions went with it" : "The page break is gone",
    });
  }

  const forget = (id: string) =>
    setLeaving((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });

  function finishDelete(id: Id<"blocks">) {
    const timer = pendingDeletes.current.get(id);
    if (timer === undefined) return;
    window.clearTimeout(timer);
    pendingDeletes.current.delete(id);
    void tracked(removeBlock({ blockId: id })).finally(() => forget(id));
  }

  function undoDelete(id: Id<"blocks">) {
    const timer = pendingDeletes.current.get(id);
    if (timer === undefined) return;
    window.clearTimeout(timer);
    pendingDeletes.current.delete(id);
    forget(id);
    setSelected(id);
  }

  function deleteQuestion(id: Id<"blocks">) {
    if (selected === id) setSelected(null);
    setLeaving((prev) => new Set(prev).add(id));
    pendingDeletes.current.set(
      id,
      window.setTimeout(() => finishDelete(id), UNDO_MS),
    );
    toast("Question deleted", {
      detail: "Any logic rule that points at it goes too.",
      action: { label: "Undo", onClick: () => undoDelete(id) },
    });
  }

  async function duplicate(id: Id<"blocks">) {
    const copy = await tracked(duplicateBlock({ blockId: id }));
    if (copy) setSelected(copy);
    toast("Duplicated");
  }

  async function dupPage(id: Id<"blocks">) {
    const copy = await tracked(duplicatePage({ blockId: id }));
    if (copy) setSelected(copy);
    toast("Page duplicated");
  }

  /** Opens a question's settings: beside the canvas, or as a sheet on a phone. */
  function openSettings(id: Id<"blocks">) {
    setSelected(id);
    setSheet(true);
  }

  // ⌘Z first brings back a question still waiting on its toast's Undo.
  const pendingUndo = useRef(undoDelete);
  useEffect(() => {
    pendingUndo.current = undoDelete;
  });
  useEffect(() => {
    const onUndo = (e: Event) => {
      const newest = [...pendingDeletes.current.keys()].pop();
      if (!newest) return;
      e.preventDefault();
      pendingUndo.current(newest as Id<"blocks">);
    };
    window.addEventListener(UNDO_EVENT, onUndo);
    return () => window.removeEventListener(UNDO_EVENT, onUndo);
  }, []);

  // Keyboard shortcuts, while nothing is being typed in and no dialog is open.
  const keys = useRef({ add, duplicate, deleteQuestion, nudge, blocks, selected });
  useEffect(() => {
    keys.current = { add, duplicate, deleteQuestion, nudge, blocks, selected };
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target instanceof HTMLElement ? e.target : null;
      if (e.defaultPrevented || el?.closest("input, textarea, select, [contenteditable='true'], [role='dialog'], .ui-modal")) return;
      const k = keys.current;
      const mod = e.metaKey || e.ctrlKey;
      const at = k.blocks.findIndex((b) => b._id === k.selected);
      const block = at >= 0 ? k.blocks[at]! : null;
      const question = block && block.kind !== "pagebreak" ? block : null;
      if (e.key === "?" && !mod) {
        e.preventDefault();
        setShortcuts(true);
      } else if (mod && e.shiftKey && e.key.toLowerCase() === "p") {
        e.preventDefault();
        openPreview({});
      } else if (mod && e.key.toLowerCase() === "d" && question) {
        e.preventDefault();
        void k.duplicate(question._id);
      } else if (mod && e.key === "Enter") {
        e.preventDefault();
        void k.add("short-text");
      } else if ((e.key === "Delete" || e.key === "Backspace") && !mod && question) {
        e.preventDefault();
        k.deleteQuestion(question._id);
      } else if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown") && block) {
        e.preventDefault();
        void k.nudge(block._id, e.key === "ArrowUp" ? -1 : 1);
      } else if (!mod && !e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown") && k.blocks.length) {
        e.preventDefault();
        const next = at < 0 ? (e.key === "ArrowUp" ? k.blocks.length - 1 : 0) : at + (e.key === "ArrowUp" ? -1 : 1);
        const target = k.blocks[Math.max(0, Math.min(k.blocks.length - 1, next))];
        if (target) {
          setSelected(target._id);
          document.querySelector(`[data-block-id="${target._id}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
        }
      } else if (e.key === "Escape" && k.selected) {
        setSelected(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!form) return <PageSkeleton kind="editor" label="Opening the form" />;

  const runs = pageRuns(blocks);

  function askPageDelete(id: Id<"blocks">) {
    const run = runs.find((r) => r.id === id);
    setPageDel({ id, title: run?.title ?? "this page", count: run?.count ?? 0 });
  }

  // The right-click menus: what each card's own buttons do, and what is
  // otherwise a trip to its settings.
  const questionMenu = (b: Block, i: number) =>
    menu(
      () => {
        const canRequire = !!b.type && b.type !== "hidden" && !CONTENT_TYPES.has(b.type);
        return [
          { label: "Settings", icon: <Settings2 size={16} aria-hidden />, onSelect: () => openSettings(b._id) },
          canRequire && {
            label: b.required ? "Make optional" : "Make required",
            icon: <Asterisk size={16} aria-hidden />,
            onSelect: () => {
              void tracked(updateBlock({ blockId: b._id, patch: { required: !b.required } }));
              toast(b.required ? "Optional now" : "Required now");
            },
          },
          canRequire && {
            label: "Change type",
            icon: <Replace size={16} aria-hidden />,
            onSelect: () => {
              openSettings(b._id);
              // The type picker is in the settings; open it once they are drawn.
              window.setTimeout(() => document.querySelector<HTMLElement>('[aria-label="Field type"]')?.click(), 60);
            },
          },
          { label: "Duplicate", icon: <Copy size={16} aria-hidden />, onSelect: () => void duplicate(b._id), divide: true },
          { label: "Add a question below", icon: <Plus size={16} aria-hidden />, onSelect: () => setPickerAt(i + 1) },
          { label: "Move up", icon: <ChevronUp size={16} aria-hidden />, onSelect: () => void nudge(b._id, -1), disabled: i === 0 },
          {
            label: "Move down",
            icon: <ChevronDown size={16} aria-hidden />,
            onSelect: () => void nudge(b._id, 1),
            disabled: i >= blocks.length - 1,
          },
          {
            label: "Comment",
            icon: <MessageSquare size={16} aria-hidden />,
            divide: true,
            onSelect: () => {
              setSelected(b._id);
              onComment(b._id);
            },
          },
          { label: "Preview the form", icon: <Eye size={16} aria-hidden />, onSelect: () => openPreview() },
          { label: "Delete", icon: <Trash2 size={16} aria-hidden />, tone: "danger", divide: true, onSelect: () => deleteQuestion(b._id) },
        ];
      },
      { label: "Question actions", title: b.title || "Untitled question" },
    );

  const pageBreakMenu = (b: Block, i: number) =>
    menu(
      () => [
        { label: "Move page up", icon: <ChevronUp size={16} aria-hidden />, onSelect: () => void nudge(b._id, -1), disabled: i === 0 },
        {
          label: "Move page down",
          icon: <ChevronDown size={16} aria-hidden />,
          onSelect: () => void nudge(b._id, 1),
          disabled: i >= blocks.length - 1,
        },
        { label: "Add a question below", icon: <Plus size={16} aria-hidden />, onSelect: () => setPickerAt(i + 1) },
        { label: "Duplicate page", icon: <Copy size={16} aria-hidden />, divide: true, onSelect: () => void dupPage(b._id) },
        { label: "Delete page", icon: <Trash2 size={16} aria-hidden />, tone: "danger", divide: true, onSelect: () => askPageDelete(b._id) },
      ],
      { label: "Page actions", title: b.pageName || "Untitled page" },
    );

  const pageChipMenu = (r: Run, i: number) => {
    const lead = runs[0]?.id === null ? 1 : 0;
    return menu(
      () => [
        {
          label: "Go to page",
          icon: <Rows3 size={16} aria-hidden />,
          onSelect: () => {
            setSelected(r.anchor);
            scrollToBlock(r.anchor);
          },
        },
        r.id !== null && {
          label: "Move page up",
          icon: <ChevronUp size={16} aria-hidden />,
          onSelect: () => void movePage(i, i - 1),
          disabled: i - 1 < lead,
          divide: true,
        },
        r.id !== null && {
          label: "Move page down",
          icon: <ChevronDown size={16} aria-hidden />,
          onSelect: () => void movePage(i, i + 1),
          disabled: i >= runs.length - 1,
        },
        r.id !== null && { label: "Duplicate page", icon: <Copy size={16} aria-hidden />, onSelect: () => void dupPage(r.id!) },
        r.id !== null && {
          label: "Delete page",
          icon: <Trash2 size={16} aria-hidden />,
          tone: "danger",
          divide: true,
          onSelect: () => setPageDel({ id: r.id!, title: r.title, count: r.count }),
        },
      ],
      { label: "Page actions", title: r.title },
    );
  };
  const breaks = blocks.filter((b) => b.kind === "pagebreak").length;
  const firstBreak = blocks.findIndex((b) => b.kind === "pagebreak");
  const totalPages = 1 + (breaks === 0 ? 1 : firstBreak > 0 ? breaks + 1 : breaks);
  const welcomeStandalone = blocks[0]?.kind === "pagebreak";
  const pageNumber = (id: string) =>
    String(runs.findIndex((r) => r.id === id) + 2).padStart(2, "0");

  /* Questions are numbered; page breaks are not, so a number always names the
     question a respondent would count. */
  const numbers = new Map<string, number>();
  let counted = 0;
  for (const b of blocks) if (b.kind !== "pagebreak") numbers.set(b._id, ++counted);

  const fields = blocks.filter((b) => b.kind === "field");
  const ruleCount = (id: string) =>
    (rules ?? []).filter((r) => r.targetId === id || conditionsOf(r).some((c) => c.blockId === id))
      .length;

  /* A plain function rather than a component: it holds no state of its own, and
     a component declared here would remount on every render. */
  const renderSlot = (index: number) => (
    <div
      key={`slot-${index}`}
      className="lf-insert"
      data-armed={dragging ? "true" : undefined}
      data-on={overSlot === index ? "true" : undefined}
      onDragOver={(e) => {
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = payload.current?.kind === "new" ? "copy" : "move";
        setOverCard(null);
        setOverSlot(index);
      }}
      onDragLeave={() => setOverSlot((v) => (v === index ? null : v))}
      onDrop={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void dropAtSlot(index);
      }}
    >
      <span className="lf-insert-rule" />
      <button type="button" className="lf-insert-pill" onClick={() => setPickerAt(index)}>
        <Plus size={15} strokeWidth={2.2} aria-hidden />
        Add field
      </button>
      <span className="lf-insert-rule" />
    </div>
  );

  /** A card is a drop target too: its top half drops before it, the bottom after. */
  const cardDrop = (b: Block, i: number) => ({
    onDragOver: (e: DragEvent<HTMLElement>) => {
      if (!payload.current) return;
      e.preventDefault();
      e.stopPropagation();
      e.dataTransfer.dropEffect = payload.current.kind === "new" ? "copy" : "move";
      const r = e.currentTarget.getBoundingClientRect();
      const before = e.clientY - r.top < r.height / 2;
      setOverSlot(null);
      if (overCard?.id !== b._id || overCard.before !== before) setOverCard({ id: b._id, before });
    },
    onDragLeave: (e: DragEvent<HTMLElement>) => {
      if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
      setOverCard((v) => (v?.id === b._id ? null : v));
    },
    onDrop: (e: DragEvent<HTMLElement>) => {
      e.preventDefault();
      e.stopPropagation();
      const r = e.currentTarget.getBoundingClientRect();
      const before = e.clientY - r.top < r.height / 2;
      void dropAtSlot(before ? i : i + 1);
    },
  });

  const indicator = (b: Block) => {
    // "new" is a library drag, which may land anywhere; a card never on itself.
    const showing = overCard?.id === b._id && dragging !== null && dragging !== b._id;
    if (!showing) return null;
    return <span className="lf-dropline" data-at={overCard!.before ? "before" : "after"} />;
  };

  const patchWelcome = (p: Partial<{ title: string; message: string; button: string }>) =>
    tracked(
      updateForm({
        formId,
        patch: { welcome: { title: "", message: "", ...(form.welcome ?? {}), ...p } },
      }),
    );
  const patchThanks = (p: Partial<{ title: string; message: string }>) =>
    tracked(
      updateForm({
        formId,
        patch: { thanks: { title: "", message: "", ...(form.thanks ?? {}), ...p } },
      }),
    );

  const activeRun = active?.kind === "pagebreak" ? runs.find((r) => r.id === active._id) : null;

  const settings =
    active?.kind === "field" ? (
      <FieldSettings block={active} fields={fields} rules={rules ?? []} />
    ) : active?.kind === "content" ? (
      <ContentSettings block={active} imageUrl={form.images?.[active._id] ?? null} />
    ) : active?.kind === "pagebreak" ? (
      <PageSettings
        block={active}
        count={activeRun?.count ?? 0}
        onDelete={() =>
          setPageDel({
            id: active._id,
            title: activeRun?.title ?? "this page",
            count: activeRun?.count ?? 0,
          })
        }
      />
    ) : (
      <NothingSelected />
    );

  return (
    <div className="lf-build">
      {/* ---------- library ---------- */}
      <aside className="lf-panel" data-pad="tight">
        <Input
          inputSize="sm"
          value={libTerm}
          onChange={(e) => setLibTerm(e.target.value)}
          placeholder="Search fields"
          aria-label="Search field types"
          icon={<Search size={16} strokeWidth={1.8} aria-hidden />}
        />
        <p className="lf-library-lede">Drag a field in, or click to add</p>

        <div className="lf-library">
          {library.length === 0 && (
            <p className="lf-library-lede">Nothing matches “{libTerm}”.</p>
          )}
          {FIELD_GROUPS.map((group) => {
            const items = library.filter((t) => t.group === group);
            if (!items.length) return null;
            return (
              <div key={group}>
                <div className="lf-library-group">{group}</div>
                {items.map((t) => (
                  <button
                    key={t.type}
                    type="button"
                    className="lf-fieldtile"
                    draggable
                    onDragStart={(e) => onTileDragStart(e, t.type)}
                    onDragEnd={onDragFinished}
                    onClick={() => add(t.type)}
                  >
                    <span className="lf-fieldtile-mark">
                      <FieldIcon name={t.icon} />
                    </span>
                    <span className="lf-fieldtile-label">{t.label}</span>
                    {PAID_TYPES[t.type] && plan && !plan.features[PAID_TYPES[t.type]!] && <ProChip feature={PAID_TYPES[t.type]} />}
                    <span className="lf-fieldtile-grip" aria-hidden>
                      <GripVertical size={15} strokeWidth={1.8} />
                    </span>
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      </aside>

      {/* ---------- canvas ---------- */}
      <div className="lf-canvas">
        <section id="lf-welcome" className="lf-panel lf-screen">
          <div className="lf-screen-label">Welcome screen · what people see first</div>
          <DraftTextarea
            className="lf-inline-edit"
            data-size="h2"
            rows={1}
            onKeyDown={oneLine}
            title="Click to edit"
            aria-label="Welcome title"
            placeholder="Give this form a title"
            value={form.welcome?.title ?? ""}
            onCommit={(title) => patchWelcome({ title })}
          />
          <DraftTextarea
            className="lf-inline-edit"
            data-size="lede"
            rows={2}
            title="Click to edit"
            aria-label="Welcome message"
            placeholder="Add a line about what this form is for"
            value={form.welcome?.message ?? ""}
            onCommit={(message) => patchWelcome({ message })}
          />
          {welcomeStandalone && (
            <div className="lf-welcome-cta">
              <DraftInput
                className="lf-welcome-button"
                aria-label="Start button label"
                title="Click to edit the button label"
                value={form.welcome?.button ?? "Start"}
                onCommit={(button) => patchWelcome({ button: button || "Start" })}
              />
              <span className="lf-proprow-hint" style={{ flex: 1, minWidth: 180 }}>
                Only you see this note. It never appears on the form. This page stands alone:
                people read it, press the button, and the questions start on page 02.
              </span>
            </div>
          )}
        </section>

        {!welcomeStandalone && (
          <div style={{ display: "flex", justifyContent: "center", margin: "10px 0 2px" }}>
            <Button
              variant="ghost"
              size="sm"
              iconLeft={<Rows3 size={15} strokeWidth={1.8} aria-hidden />}
              onClick={async () => {
                await addPage(0);
                toast("Page break added", {
                  detail: "Everything after the welcome screen starts on page 2",
                });
              }}
            >
              Page break after welcome
            </Button>
          </div>
        )}

        {blocks.map((b, i) => (
          <Fragment key={b._id}>
            {renderSlot(i)}
            {b.kind === "pagebreak" ? (
              <div
                id={`blk-${b._id}`}
                className="lf-pagebreak"
                data-block-id={b._id}
                data-selected={b._id === selected ? "true" : undefined}
                data-dragging={b._id === dragging ? "true" : undefined}
                draggable
                onPointerDown={onCardPointerDown}
                onDragStart={(e) => onCardDragStart(e, b._id)}
                onDragEnd={onDragFinished}
                onClick={() => setSelected(b._id)}
                {...cardDrop(b, i)}
                {...pageBreakMenu(b, i)}
              >
                {indicator(b)}
                <span className="lf-pagebreak-no">{pageNumber(b._id)}</span>
                <DraftInput
                  className="lf-pagebreak-name"
                  aria-label="Page name"
                  placeholder="Untitled page"
                  value={b.pageName ?? ""}
                  onCommit={(pageName) =>
                    tracked(updateBlock({ blockId: b._id, patch: { pageName } }))
                  }
                />
                <span className="lf-pagebreak-label">Page break</span>
                <IconButton label="Move page up" disabled={i === 0} onClick={() => nudge(b._id, -1)}>
                  <ChevronUp size={16} strokeWidth={1.8} aria-hidden />
                </IconButton>
                <IconButton
                  label="Move page down"
                  disabled={i >= blocks.length - 1}
                  onClick={() => nudge(b._id, 1)}
                >
                  <ChevronDown size={16} strokeWidth={1.8} aria-hidden />
                </IconButton>
                <IconButton label="Duplicate page" onClick={() => void dupPage(b._id)}>
                  <Copy size={15} strokeWidth={1.8} aria-hidden />
                </IconButton>
                <IconButton label="Delete page" onClick={() => askPageDelete(b._id)}>
                  <Trash2 size={15} strokeWidth={1.8} aria-hidden />
                </IconButton>
                <span
                  className="lf-pagebreak-grip"
                  aria-hidden
                  title="Drag to reorder"
                  onMouseEnter={() => {
                    gripArm.current = true;
                  }}
                >
                  <GripVertical size={16} strokeWidth={1.8} />
                </span>
              </div>
            ) : (
              <article
                id={`blk-${b._id}`}
                className="lf-qcard"
                data-block-id={b._id}
                data-selected={b._id === selected ? "true" : undefined}
                data-dragging={b._id === dragging ? "true" : undefined}
                style={
                  presence?.[b._id]?.[0]
                    ? { boxShadow: `inset 0 0 0 2px ${presence[b._id]![0]!.color}, var(--shadow-md)` }
                    : undefined
                }
                onClick={() => setSelected(b._id)}
                draggable
                onPointerDown={onCardPointerDown}
                onDragStart={(e) => onCardDragStart(e, b._id)}
                onDragEnd={onDragFinished}
                {...cardDrop(b, i)}
                {...questionMenu(b, i)}
              >
                {indicator(b)}
                <span className="lf-qcard-rail">
                  {/* The grip arms on hover too, so a press that starts there is
                      a drag even when it lands on something the guard refuses. */}
                  <span
                    className="lf-qcard-grip"
                    aria-hidden
                    title="Drag to reorder"
                    onMouseEnter={() => {
                      gripArm.current = true;
                    }}
                  >
                    <GripVertical size={17} strokeWidth={1.8} />
                  </span>
                  <span className="lf-qcard-index">
                    {String(numbers.get(b._id) ?? 0).padStart(2, "0")}
                  </span>
                </span>

                <div className="lf-qcard-body">
                  <div className="lf-qcard-type">
                    <FieldIcon name={fieldType(b.type).icon} size={14} />
                    <span>{fieldType(b.type).label}</span>
                    {ruleCount(b._id) > 0 && (
                      <span className="lf-qcard-logic">
                        <GitBranch size={12} strokeWidth={1.9} aria-hidden />
                        Logic
                      </span>
                    )}
                    {(commentCounts?.[b._id] ?? 0) > 0 && (
                      <button
                        type="button"
                        className="lf-qcard-comments"
                        title={`${commentCounts![b._id]} open ${commentCounts![b._id] === 1 ? "comment" : "comments"}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelected(b._id);
                          onComment(b._id);
                        }}
                      >
                        <MessageSquare size={12} strokeWidth={2} aria-hidden />
                        {commentCounts![b._id]}
                      </button>
                    )}
                    {(presence?.[b._id] ?? []).map((p) => (
                      <span
                        key={p.name}
                        className="lf-qcard-presence"
                        style={{ background: p.color }}
                        title={`${p.name} is editing this question`}
                      >
                        <span>
                          {p.name
                            .split(" ")
                            .map((w) => w[0])
                            .join("")
                            .slice(0, 2)}
                        </span>
                        {p.name.split(" ")[0]} is editing
                      </span>
                    ))}
                  </div>
                  <h4 className="lf-qcard-title">
                    {b.title || (b.kind === "content" ? fieldType(b.type).label : "Untitled question")}
                    {b.required && (
                      <span className="lf-qcard-required" title="Required">
                        *
                      </span>
                    )}
                  </h4>
                  {b.help && <p className="lf-qcard-help">{b.help}</p>}
                  <div className="lf-qcard-preview">
                    <QuestionPreview
                      type={b.type ?? null}
                      options={b.options}
                      rows={b.rows}
                      scaleMin={b.scaleMin}
                      scaleMax={b.scaleMax}
                      maxSeconds={b.maxSeconds}
                      imageUrl={form.images?.[b._id] ?? null}
                      alt={b.alt}
                      videoUrl={b.videoUrl}
                      bookingUrl={b.bookingUrl}
                    />
                  </div>
                </div>

                <div className="lf-qcard-actions">
                  <IconButton
                    label="Settings for this question"
                    onClick={(e) => {
                      e.stopPropagation();
                      openSettings(b._id);
                    }}
                  >
                    <Settings2 size={15} strokeWidth={1.8} aria-hidden />
                  </IconButton>
                  <IconButton
                    label="Duplicate this question"
                    onClick={(e) => {
                      e.stopPropagation();
                      void duplicate(b._id);
                    }}
                  >
                    <Copy size={15} strokeWidth={1.8} aria-hidden />
                  </IconButton>
                  <IconButton
                    label="Delete this question"
                    tone="danger"
                    onClick={(e) => {
                      e.stopPropagation();
                      void deleteQuestion(b._id);
                    }}
                  >
                    <Trash2 size={15} strokeWidth={1.8} aria-hidden />
                  </IconButton>
                </div>

                <div className="lf-qcard-tools" onClick={(e) => e.stopPropagation()}>
                  <span
                    className="lf-qcard-tools-grip"
                    aria-hidden
                    title="Drag to reorder"
                    onMouseEnter={() => {
                      gripArm.current = true;
                    }}
                  >
                    <GripVertical size={15} strokeWidth={1.8} />
                  </span>
                  <IconButton label="Move up" disabled={i === 0} onClick={() => nudge(b._id, -1)}>
                    <ChevronUp size={15} strokeWidth={1.8} aria-hidden />
                  </IconButton>
                  <IconButton
                    label="Move down"
                    disabled={i >= blocks.length - 1}
                    onClick={() => nudge(b._id, 1)}
                  >
                    <ChevronDown size={15} strokeWidth={1.8} aria-hidden />
                  </IconButton>
                  <IconButton
                    label="Comment on this question"
                    onClick={() => {
                      setSelected(b._id);
                      onComment(b._id);
                    }}
                  >
                    <MessageSquare size={15} strokeWidth={1.8} aria-hidden />
                  </IconButton>
                </div>
              </article>
            )}
          </Fragment>
        ))}

        {renderSlot(blocks.length)}

        {dragging === "new" && (
          <div
            className="lf-enddrop"
            data-on={overSlot === -1 ? "true" : undefined}
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = "copy";
              setOverCard(null);
              setOverSlot(-1);
            }}
            onDragLeave={() => setOverSlot((v) => (v === -1 ? null : v))}
            onDrop={(e) => {
              e.preventDefault();
              void dropAtSlot(blocks.length);
            }}
          >
            Drop here to add at the end
          </div>
        )}

        <div className="lf-canvas-foot">
          <Button
            iconLeft={<Plus size={16} strokeWidth={1.8} aria-hidden />}
            onClick={() => setPickerAt(insertIndex())}
          >
            Add question
          </Button>
          <Button
            variant="secondary"
            iconLeft={<Rows3 size={16} strokeWidth={1.8} aria-hidden />}
            onClick={() => addPage()}
          >
            Add page
          </Button>
        </div>

        <section className="lf-screen lf-screen-thanks">
          <div className="lf-screen-label">Thank-you screen</div>
          <DraftTextarea
            className="lf-inline-edit"
            data-size="h3"
            rows={1}
            onKeyDown={oneLine}
            title="Click to edit"
            aria-label="Thank-you title"
            placeholder="Thank you"
            value={form.thanks?.title ?? ""}
            onCommit={(title) => patchThanks({ title })}
          />
          <DraftTextarea
            className="lf-inline-edit"
            data-size="body"
            rows={2}
            title="Click to edit"
            aria-label="Thank-you message"
            placeholder="Your answers are in. We will be in touch."
            value={form.thanks?.message ?? ""}
            onCommit={(message) => patchThanks({ message })}
          />
        </section>
      </div>

      {/* ---------- inspector ---------- */}
      <aside className="lf-inspector">
        <section className="lf-panel" data-pad="tight">
          <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 12 }}>
            <span style={{ flex: 1, fontSize: 14, fontWeight: 500 }}>Pages</span>
            <span style={{ fontSize: 12.5, color: "var(--color-text-tertiary)" }}>
              {totalPages} pages
            </span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div className="lf-pagechip-row">
              <span className="lf-pagechip-lead" title="Always the first page">
                <Lock size={13} strokeWidth={1.8} aria-hidden />
              </span>
              <button
                type="button"
                className="lf-pagechip"
                data-active={selected === null ? "true" : undefined}
                onClick={() => {
                  setSelected(null);
                  scrollToBlock("welcome");
                }}
              >
                <span className="lf-pagechip-no">01</span>
                <span className="lf-pagechip-title">Welcome screen</span>
                <span className="lf-pagechip-count">Intro · locked first</span>
              </button>
            </div>
            {runs.map((r, i) => {
              const draggable = r.id !== null;
              return (
                <div
                  key={r.anchor}
                  className="lf-pagechip-row"
                  data-dragging={pageDrag === i ? "true" : undefined}
                  data-over={
                    pageOver === i && pageDrag !== null && pageDrag !== i ? "true" : undefined
                  }
                  draggable={draggable}
                  onDragStart={(e) => {
                    if (!draggable) return;
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", `lf-page:${i}`);
                    setPageDrag(i);
                  }}
                  onDragOver={(e) => {
                    if (pageDrag === null) return;
                    e.preventDefault();
                    if (pageOver !== i) setPageOver(i);
                  }}
                  onDrop={(e) => {
                    if (pageDrag === null) return;
                    e.preventDefault();
                    void movePage(pageDrag, i);
                  }}
                  onDragEnd={() => {
                    setPageDrag(null);
                    setPageOver(null);
                  }}
                  {...pageChipMenu(r, i)}
                >
                  <span className="lf-pagechip-lead" data-grip={draggable ? "true" : undefined}>
                    {draggable ? (
                      <GripVertical size={14} strokeWidth={1.8} aria-hidden />
                    ) : (
                      <Lock size={13} strokeWidth={1.8} aria-hidden />
                    )}
                  </span>
                  <button
                    type="button"
                    className="lf-pagechip"
                    data-active={r.ids.includes(selected as Id<"blocks">) ? "true" : undefined}
                    onClick={() => {
                      setSelected(r.anchor);
                      scrollToBlock(r.anchor);
                    }}
                  >
                    <span className="lf-pagechip-no">{String(i + 2).padStart(2, "0")}</span>
                    <span className="lf-pagechip-title">{r.title}</span>
                    <span className="lf-pagechip-count">
                      {r.count === 1 ? "1 question" : `${r.count} questions`}
                    </span>
                  </button>
                  {r.id !== null && (
                    <IconButton
                      label={`Delete ${r.title}`}
                      onClick={() => setPageDel({ id: r.id!, title: r.title, count: r.count })}
                    >
                      <Trash2 size={14} strokeWidth={1.8} aria-hidden />
                    </IconButton>
                  )}
                </div>
              );
            })}
          </div>
          <Button
            variant="ghost"
            size="sm"
            style={{ marginTop: 8, paddingLeft: 6 }}
            iconLeft={<Plus size={15} strokeWidth={1.8} aria-hidden />}
            onClick={async () => {
              const id = await addPage();
              if (id) window.setTimeout(() => scrollToBlock(id), 120);
            }}
          >
            Add page
          </Button>
        </section>

        {/* Beside the canvas on a wide screen. On a phone, a sheet from the
            bottom, opened by a question's settings button. */}
        {!narrow && settings}
        {narrow && sheet && active && (
          <Portal>
            <span className="lf-inspector-scrim" onClick={() => setSheet(false)} aria-hidden />
            <DialogBox
              className="lf-inspector-sheet"
              aria-label="Question settings"
              onKeyDown={(e) => {
                if (e.key === "Escape" && !e.defaultPrevented) setSheet(false);
              }}
            >
              <div className="lf-inspector-sheet-head">
                <span>{active.kind === "pagebreak" ? "Page settings" : "Question settings"}</span>
                <Button size="sm" onClick={() => setSheet(false)}>
                  Done
                </Button>
              </div>
              {settings}
            </DialogBox>
          </Portal>
        )}
      </aside>

      {pickerAt !== null && (
        <FieldPicker onPick={(type) => add(type, pickerAt)} onClose={() => setPickerAt(null)} />
      )}

      {shortcuts && (
        <Modal
          title="Keyboard shortcuts"
          description="In the builder, while you are not typing in a field."
          onClose={() => setShortcuts(false)}
          width={460}
          footer={<Button onClick={() => setShortcuts(false)}>Done</Button>}
        >
          <dl className="lf-shortcuts">
            {SHORTCUTS.map(([keys, what]) => (
              <Fragment key={what}>
                <dt>
                  {keys.split(" ").map((k) => (
                    <kbd key={k}>{k}</kbd>
                  ))}
                </dt>
                <dd>{what}</dd>
              </Fragment>
            ))}
          </dl>
        </Modal>
      )}

      {pageDel && (
        <Modal
          title={`Delete ${pageDel.title}?`}
          description={
            pageDel.count === 0
              ? "The page break goes away and its questions merge into the page above."
              : `The page break and its ${pageDel.count === 1 ? "question" : `${pageDel.count} questions`} will be deleted. This cannot be undone.`
          }
          onClose={() => setPageDel(null)}
          width={460}
          footer={
            <>
              <Button variant="secondary" onClick={() => setPageDel(null)}>
                Keep it
              </Button>
              <Button variant="destructive" onClick={confirmPageDelete}>
                Delete page
              </Button>
            </>
          }
        >
          {null}
        </Modal>
      )}
    </div>
  );
}

/** A title wraps like a paragraph but stays one line: Enter finishes it. */
function oneLine(e: ReactKeyboardEvent<HTMLTextAreaElement>) {
  if (e.key === "Enter") {
    e.preventDefault();
    e.currentTarget.blur();
  }
}
