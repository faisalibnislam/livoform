"use client";

import { useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useQuery } from "convex/react";
import {
  ChartPie,
  Copy,
  FileText,
  Inbox,
  LayoutGrid,
  LayoutTemplate,
  Plus,
  Rocket,
  Search,
  Settings2,
} from "lucide-react";
import type { ReactNode } from "react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { Input, Modal } from "@/components/ui";
import { useToast } from "@/components/ui/Toast";
import { useAskMaybe } from "./ai/AskProvider";
import { LivoformAiMark } from "@/components/brand/LivoformAiMark";

/**
 * Cmd-K. Things to do first - make a form, and, inside the builder, publish
 * it or copy its link - then the person's own forms and the app's sections.
 * Arrow keys move, Enter runs, Escape closes. It does nothing clever with
 * ranking: the shortest honest thing that finds a form by name.
 */
type Entry = {
  key: string;
  label: string;
  meta: string;
  icon: ReactNode;
  group: "Actions" | "Forms" | "Go to";
  /** Extra words it answers to, beyond its label. */
  also?: string;
  run: () => void;
};

const icon = (I: typeof FileText) => <I size={16} strokeWidth={1.8} aria-hidden />;

export function CommandPalette({ onClose, onCreate }: { onClose: () => void; onCreate: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const pathname = usePathname() ?? "";
  const ask = useAskMaybe();
  const [term, setTerm] = useState("");
  const [cursor, setCursor] = useState(0);
  const list = useRef<HTMLDivElement | null>(null);
  const data = useQuery(api.forms.picker, {});
  const editingId = /^\/app\/forms\/([^/?#]+)/.exec(pathname)?.[1] as Id<"forms"> | undefined;
  const editing = useQuery(api.forms.get, editingId ? { formId: editingId } : "skip");

  const entries = useMemo<Entry[]>(() => {
    const go = (href: string) => () => {
      onClose();
      router.push(href);
    };
    const actions: Entry[] = [
      {
        key: "create",
        label: "Create a form",
        meta: "From scratch or a template",
        icon: icon(Plus),
        group: "Actions",
        also: "new form",
        run: () => {
          onClose();
          onCreate();
        },
      },
    ];
    if (editing) {
      actions.push(
        {
          key: "publish",
          label: editing.status === "published" ? "Publish the latest changes" : "Publish this form",
          meta: editing.title,
          icon: icon(Rocket),
          group: "Actions",
          also: "publish go live",
          run: go(`/app/forms/${editing._id}?open=publish`),
        },
        {
          key: "copy",
          label: "Copy the form link",
          meta: editing.url,
          icon: icon(Copy),
          group: "Actions",
          also: "share url",
          run: () => {
            onClose();
            navigator.clipboard
              .writeText(`https://${editing.url}`)
              .then(() =>
                toast("Link copied", {
                  detail: editing.status === "published" ? editing.url : `${editing.url} (opens once the form is published)`,
                }),
              )
              .catch(() => toast("Livoform could not reach the clipboard", { tone: "error" }));
          },
        },
      );
    }
    if (ask) {
      actions.push({
        key: "ask",
        label: editing ? "Ask Livoform AI about this form" : "Livoform AI",
        meta: `${ask.left} form ${ask.left === 1 ? "credit" : "credits"} left`,
        icon: <LivoformAiMark size={18} />,
        group: "Actions",
        also: "ai assistant",
        run: () => {
          onClose();
          ask.setDrawerOpen(true);
        },
      });
    }
    actions.push(
      { key: "responses", label: "Go to responses", meta: "Everything people have sent you", icon: icon(Inbox), group: "Actions", run: go("/app/responses") },
      { key: "analytics", label: "Go to analytics", meta: "Views, finishes and drop-off", icon: icon(ChartPie), group: "Actions", run: go("/app/analytics") },
      { key: "templates", label: "Browse templates", meta: "Start from one that works", icon: icon(LayoutTemplate), group: "Actions", run: go("/app/templates") },
    );

    const forms: Entry[] = (data ?? []).map((f) => ({
      key: f._id,
      label: f.title,
      meta: `${f.status === "published" ? "Live" : f.status === "closed" ? "Closed" : "Draft"} · ${f.questions} questions`,
      icon: icon(FileText),
      group: "Forms",
      run: go(`/app/forms/${f._id}`),
    }));

    const sections: Entry[] = [
      { key: "s-home", label: "Dashboard", meta: "Section", icon: icon(LayoutGrid), group: "Go to", run: go("/app") },
      { key: "s-forms", label: "Forms", meta: "Section", icon: icon(FileText), group: "Go to", run: go("/app/forms") },
      { key: "s-settings", label: "Settings", meta: "Your account, companies and exports", icon: icon(Settings2), group: "Go to", run: go("/app/settings") },
      { key: "s-notify", label: "Notification settings", meta: "Settings", icon: icon(Settings2), group: "Go to", also: "email alerts", run: go("/app/settings?tab=notifications") },
    ];

    const q = term.trim().toLowerCase();
    if (!q) return [...actions, ...forms.slice(0, 5), ...sections];
    const fits = (e: Entry) => `${e.label} ${e.also ?? ""}`.toLowerCase().includes(q);
    // An account can have thousands of forms; past this many, a longer word finds it sooner.
    return [...actions.filter(fits), ...forms.filter(fits).slice(0, 50), ...sections.filter(fits)];
  }, [ask, data, editing, onClose, onCreate, router, term, toast]);

  const at = Math.min(cursor, Math.max(0, entries.length - 1));

  function move(by: number) {
    if (!entries.length) return;
    const next = (at + by + entries.length) % entries.length;
    setCursor(next);
    list.current?.querySelector<HTMLElement>(`[data-index="${next}"]`)?.scrollIntoView({ block: "nearest" });
  }

  let lastGroup = "";
  return (
    <Modal title="Search" onClose={onClose} width={560}>
      <Input
        autoFocus
        value={term}
        onChange={(e) => {
          setTerm(e.target.value);
          setCursor(0);
        }}
        placeholder="Something to do, a form, or where to go"
        icon={<Search size={17} strokeWidth={1.8} aria-hidden />}
        role="combobox"
        aria-expanded
        aria-controls="lf-palette-list"
        aria-activedescendant={entries[at] ? `lf-palette-${entries[at].key}` : undefined}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            move(1);
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            move(-1);
          } else if (e.key === "Enter") {
            e.preventDefault();
            entries[at]?.run();
          }
        }}
      />
      <div ref={list} id="lf-palette-list" role="listbox" aria-label="Results" className="lf-rows lf-palette-list">
        {entries.length === 0 ? (
          <p className="lf-palette-empty">Nothing matches “{term}”. Try a form’s name, or “create”.</p>
        ) : (
          entries.map((e, i) => {
            const heading = e.group !== lastGroup ? e.group : null;
            lastGroup = e.group;
            return (
              <div key={e.key}>
                {heading && <div className="lf-palette-group">{heading}</div>}
                <button
                  type="button"
                  role="option"
                  id={`lf-palette-${e.key}`}
                  data-index={i}
                  aria-selected={i === at}
                  className="lf-row lf-palette-row"
                  onMouseMove={() => i !== at && setCursor(i)}
                  onClick={e.run}
                >
                  {e.icon}
                  <span className="lf-row-main">
                    <span className="lf-row-title">{e.label}</span>
                    <span className="lf-row-meta">{e.meta}</span>
                  </span>
                </button>
              </div>
            );
          })
        )}
      </div>
      <div className="lf-palette-keys" aria-hidden>
        <span>↑ ↓ to move</span>
        <span>Enter to open</span>
        <span>Esc to close</span>
      </div>
    </Modal>
  );
}
