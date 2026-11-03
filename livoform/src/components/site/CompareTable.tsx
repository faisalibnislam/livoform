"use client";

import { useState } from "react";
import { Check, Minus, X } from "lucide-react";
import { COMPARE_ROWS, COLUMNS, type Cell, type Rival } from "@/content/compare";
import { Logo } from "@/components/brand/Logo";
import { withPlans } from "@/lib/planCopy";

/** Each product by its own logo; the name stays for screen readers. */
function ProductLogo({ name, height = 22 }: { name: string; height?: number }) {
  if (name === "Livoform") return <Logo size={height} />;
  // Only the two on the hub table have a wordmark; the rest go by name.
  if (name !== "Google Forms" && name !== "Typeform") {
    return <span style={{ fontSize: Math.round(height * 0.78), fontWeight: 600, letterSpacing: "-.01em" }}>{name}</span>;
  }
  const src = name === "Google Forms" ? "/brands/google-forms.svg" : "/brands/typeform-ink.svg";
  // Typeform's letters fill their box; Google's leave room. Evened out by eye.
  const h = Math.round(name === "Typeform" ? height * 0.8 : height);
  // Both wordmarks are about six times wider than tall.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={name} height={h} width={Math.round(h * 6.2)} style={{ display: "block", height: h, width: "auto" }} />;
}

/**
 * The comparison matrix.
 *
 * Every cell carries a word as well as a glyph, so the table never relies on
 * colour or icon alone. A dash is amber and means "offered but narrower".
 */
const TONES: Record<Cell["kind"], { bg: string; ink: string; label: string }> = {
  yes: { bg: "var(--green-100)", ink: "var(--green-600)", label: "Yes" },
  part: { bg: "var(--yellow-100)", ink: "var(--yellow-600)", label: "Partly" },
  no: { bg: "var(--red-100)", ink: "var(--red-600)", label: "No" },
};

function Mark({ cell }: { cell: Cell }) {
  const tone = TONES[cell.kind];
  const Icon = cell.kind === "yes" ? Check : cell.kind === "no" ? X : Minus;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          width: 24,
          height: 24,
          flex: "0 0 auto",
          borderRadius: "50%",
          background: tone.bg,
          color: tone.ink,
        }}
      >
        <Icon size={14} strokeWidth={2.2} aria-hidden />
        <span className="sr-only">{tone.label}</span>
      </span>
      <span style={{ fontSize: 14, color: "var(--color-text-secondary)" }}>
        {cell.note}
      </span>
    </span>
  );
}

export type Matrix = { names: string[]; rows: { label: string; cells: Cell[] }[] };

/** The hub's columns, or one rival's own rows set against Livoform. */
function matrixOf(columns?: (0 | 1 | 2)[], rival?: Rival): Matrix {
  if (rival?.rows) {
    return {
      names: [rival.name, "Livoform"],
      rows: rival.rows.map((r) => ({ label: r.label, cells: [r.them, r.us] })),
    };
  }
  const shown = columns ?? (rival?.column !== undefined ? [rival.column, 2] : [0, 1, 2]);
  return {
    names: shown.map((i) => COLUMNS[i]),
    rows: COMPARE_ROWS.map((r) => ({ label: r.label, cells: shown.map((i) => r.cells[i]) })),
  };
}

/**
 * The hub table, one rival against Livoform, or a matrix built elsewhere (two
 * rivals and Livoform). `core` is whether Core is on sale, for Livoform's plan names.
 */
export function CompareTable({
  columns,
  rival,
  matrix,
  core,
}: {
  columns?: (0 | 1 | 2)[];
  rival?: Rival;
  matrix?: Matrix;
  core: boolean;
}) {
  const { names, rows } = withPlans(matrix ?? matrixOf(columns, rival), core);

  return (
    <>
      <div className="lf-scroll-x lf-cmp-table">
      <table
        className="lf-cmp-t"
        style={{
          width: "100%",
          minWidth: names.length > 2 ? 760 : 560,
          borderCollapse: "collapse",
        }}
      >
        <thead>
          <tr>
            <th
              scope="col"
              style={{
                padding: "18px clamp(16px,2vw,26px)",
                textAlign: "left",
                verticalAlign: "top",
                borderBottom: "1px solid var(--neutral-200)",
                fontSize: 13,
                fontWeight: 400,
                color: "var(--color-text-tertiary)",
              }}
            >
              Capability
            </th>
            {names.map((name) => (
              <th
                key={name}
                scope="col"
                style={{
                  padding: "18px clamp(16px,2vw,26px)",
                  textAlign: "left",
                  verticalAlign: "top",
                  borderBottom: "1px solid var(--neutral-200)",
                  fontSize: 16,
                  fontWeight: 600,
                  letterSpacing: "-.01em",
                  color: "var(--neutral-900)",
                  background: name === "Livoform" ? "var(--blue-50)" : undefined,
                }}
              >
                <ProductLogo name={name} />
                <Tally cells={rows.map((r) => r.cells[names.indexOf(name)]!)} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label}>
              <th
                scope="row"
                style={{
                  padding: "14px clamp(16px,2vw,26px)",
                  textAlign: "left",
                  borderBottom: "1px solid var(--neutral-200)",
                  fontSize: 15,
                  fontWeight: 500,
                  color: "var(--neutral-900)",
                }}
              >
                {row.label}
              </th>
              {names.map((name, i) => (
                <td
                  key={name}
                  style={{
                    padding: "14px clamp(16px,2vw,26px)",
                    borderBottom: "1px solid var(--neutral-200)",
                    verticalAlign: "middle",
                    background: name === "Livoform" ? "var(--blue-50)" : undefined,
                  }}
                >
                  <Mark cell={row.cells[i]} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      </div>
      <CompareList names={names} rows={rows} />
    </>
  );
}

/** How a column adds up: a small stacked bar and the counts in words. */
function Tally({ cells }: { cells: Cell[] }) {
  const count = (k: Cell["kind"]) => cells.filter((c) => c.kind === k).length;
  const parts = (["yes", "part", "no"] as const).map((k) => ({ k, n: count(k) })).filter((x) => x.n > 0);
  return (
    <span className="lf-cmp-tally">
      <span className="lf-cmp-tally-bar" aria-hidden>
        {parts.map((x) => (
          <i key={x.k} data-kind={x.k} style={{ flexGrow: x.n }} />
        ))}
      </span>
      {/* The counts stay for screen readers; on screen the bar says it. */}
      <span className="sr-only">{parts.map((x) => `${x.n} ${TONES[x.k].label.toLowerCase()}`).join(", ")}</span>
    </span>
  );
}

/**
 * The same matrix on a phone, where three columns of notes cannot sit side by
 * side: one product against Livoform at a time, each capability a row.
 */
function CompareList({ names, rows }: Matrix) {
  const rivals = names.map((_, i) => i).filter((i) => names[i] !== "Livoform");
  const livoform = names.indexOf("Livoform");
  const [rival, setRival] = useState(rivals[0]);

  return (
    <div className="lf-cmp-list">
      {rivals.length > 1 && (
        <div className="lf-cmp-pick" role="radiogroup" aria-label="Compare Livoform with">
          {rivals.map((i) => (
            <button
              key={names[i]}
              type="button"
              role="radio"
              aria-checked={rival === i}
              onClick={() => setRival(i)}
            >
              <ProductLogo name={names[i]} height={16} />
            </button>
          ))}
        </div>
      )}
      <div className="lf-cmp-cols" aria-hidden>
        <span />
        {rival !== undefined && (
          <span>
            <ProductLogo name={names[rival]} height={15} />
          </span>
        )}
        {livoform >= 0 && (
          <span data-us>
            <ProductLogo name="Livoform" height={15} />
          </span>
        )}
      </div>
      <ul>
        {rows.map((row) => (
          <li key={row.label}>
            <span className="lf-cmp-label">{row.label}</span>
            <span className="lf-cmp-cells">
              {rival !== undefined && (
                <span>
                  <span className="sr-only">{names[rival]}: </span>
                  <Mark cell={row.cells[rival]} />
                </span>
              )}
              {livoform >= 0 && (
                <span data-us>
                  <span className="sr-only">Livoform: </span>
                  <Mark cell={row.cells[livoform]} />
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
