"use client";

import { useDialogFocus } from "@/components/ui/useDialogFocus";
import { useEffect, useRef, useState } from "react";
import { CirclePlus, X } from "lucide-react";
import { Portal } from "@/components/ui";
import { FIELD_GROUPS, PAID_TYPES, matchFieldTypes } from "./fieldTypes";
import { ProChip } from "@/components/plan/UpgradeSheet";
import { usePlan } from "@/components/plan/usePlan";
import { FieldIcon } from "./FieldIcon";
import { focusOnOpen, useVisibleViewport } from "@/lib/viewport";

/**
 * "What do you want to ask?" - the field picker an insert point and the Add
 * question button open. Typing narrows the list; Enter takes the first match.
 * On a phone it rises from the bottom and waits for a tap, rather than
 * opening the keyboard over the list.
 */
export function FieldPicker({
  onPick,
  onClose,
}: {
  onPick: (type: string) => void;
  onClose: () => void;
}) {
  const plan = usePlan();
  const [term, setTerm] = useState("");
  const input = useRef<HTMLInputElement | null>(null);
  const matches = matchFieldTypes(term);
  const box = useDialogFocus<HTMLDivElement>();
  useVisibleViewport();

  useEffect(() => {
    if (focusOnOpen()) input.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <Portal>
      <div
        className="lf-picker-scrim"
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          ref={box}
          tabIndex={-1}
          className="lf-picker"
          role="dialog"
          aria-modal="true"
          aria-label="Add a question"
        >
          <div className="lf-picker-head">
            <CirclePlus size={18} strokeWidth={1.8} aria-hidden />
            <input
              ref={input}
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && matches[0]) onPick(matches[0].type);
              }}
              placeholder="What do you want to ask?"
              aria-label="Search field types"
            />
            <span className="lf-kbd">ESC</span>
            <button type="button" className="lf-picker-close" aria-label="Close" onClick={onClose}>
              <X size={17} strokeWidth={1.8} aria-hidden />
            </button>
          </div>
          <div className="lf-picker-body">
            {matches.length === 0 && (
              <p className="lf-library-lede" style={{ padding: "4px 12px" }}>
                Nothing matches “{term}”.
              </p>
            )}
            {FIELD_GROUPS.map((group) => {
              const items = matches.filter((t) => t.group === group);
              if (!items.length) return null;
              return (
                <div key={group} style={{ marginBottom: 16 }}>
                  <div className="lf-library-group">{group}</div>
                  <div className="lf-picker-grid">
                    {items.map((t) => (
                      <button
                        key={t.type}
                        type="button"
                        className="lf-fieldtile"
                        style={{ cursor: "pointer" }}
                        onClick={() => onPick(t.type)}
                      >
                        <span className="lf-fieldtile-mark">
                          <FieldIcon name={t.icon} />
                        </span>
                        <span className="lf-fieldtile-label">{t.label}</span>
                        {PAID_TYPES[t.type] && plan && !plan.features[PAID_TYPES[t.type]!] && <ProChip feature={PAID_TYPES[t.type]} />}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Portal>
  );
}
