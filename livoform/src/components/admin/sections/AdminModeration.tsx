"use client";

import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import { Lock, RotateCcw, Unlock, User, X } from "lucide-react";
import { api } from "../../../../convex/_generated/api";
import { Badge, Button, EmptyState } from "@/components/ui";
import { useToast } from "@/components/ui/Toast";
import { useContextMenu } from "@/components/ui/ContextMenu";
import { relativeTime } from "@/components/app/bits";

/** Reported forms. Locking closes a form; it never deletes anything. */
export function AdminModeration() {
  const toast = useToast();
  const router = useRouter();
  const reports = useQuery(api.admin.reports, {});
  const resolve = useMutation(api.admin.resolveReport);
  const menu = useContextMenu();

  if (reports && reports.length === 0) {
    return (
      <section className="lf-panel">
        <EmptyState title="Nothing reported" description="Reports from customers appear here." />
      </section>
    );
  }

  type Report = NonNullable<typeof reports>[number];

  async function lock(r: Report) {
    await resolve({ reportId: r._id, state: "locked" });
    toast("Form locked", { detail: "It has stopped collecting. Nothing was deleted." });
  }

  async function dismiss(r: Report) {
    await resolve({ reportId: r._id, state: "dismissed" });
    toast("Report dismissed");
  }

  async function unlock(r: Report) {
    await resolve({ reportId: r._id, state: "open" });
    toast("Form unlocked", { detail: "It is back the way it was, and the owner is told." });
  }

  const reopen = (r: Report) => resolve({ reportId: r._id, state: "open" });
  const viewUser = (r: Report) => router.push(`/admin?section=users&open=${r.ownerId}`);

  const reportMenu = (r: Report) =>
    menu(
      () => [
        r.state === "locked" && { label: "Unlock", icon: <Unlock size={16} aria-hidden />, onSelect: () => void unlock(r) },
        r.state !== "dismissed" && { label: "Dismiss the report", icon: <X size={16} aria-hidden />, onSelect: () => void dismiss(r) },
        r.state === "dismissed" && { label: "Reopen", icon: <RotateCcw size={16} aria-hidden />, onSelect: () => void reopen(r) },
        r.ownerId && { label: "View user", icon: <User size={16} aria-hidden />, onSelect: () => viewUser(r) },
        r.state !== "locked" && {
          label: "Lock the form",
          icon: <Lock size={16} aria-hidden />,
          tone: "danger",
          divide: true,
          onSelect: () => void lock(r),
        },
      ],
      { label: `Actions for the report on ${r.formTitle}`, title: r.formTitle },
    );

  return (
    <>
      {(reports ?? []).map((r) => (
        <section key={r._id} className="lf-panel" {...reportMenu(r)}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
            <h3 style={{ flex: 1, margin: 0 }}>{r.formTitle}</h3>
            <Badge
              tone={r.state === "open" ? "warning" : r.state === "locked" ? "error" : "neutral"}
            >
              {r.state === "open" ? "Open" : r.state === "locked" ? "Locked" : "Dismissed"}
            </Badge>
          </div>
          <p className="lf-panel-lede">
            {r.ownerName} · reported {relativeTime(r.reportedAt)}
          </p>
          <p style={{ margin: "0 0 16px", fontSize: 15, lineHeight: 1.6, maxWidth: "68ch" }}>
            {r.reason}
          </p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {r.state !== "locked" && (
              <Button
                variant="destructive"
                size="sm"
                onClick={() => lock(r)}
              >
                Lock the form
              </Button>
            )}
            {r.state !== "dismissed" && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => dismiss(r)}
              >
                Dismiss the report
              </Button>
            )}
            {r.state === "locked" && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => unlock(r)}
              >
                Unlock
              </Button>
            )}
            {r.ownerId && (
              <Button variant="ghost" size="sm" onClick={() => viewUser(r)}>
                View user
              </Button>
            )}
            {r.state === "dismissed" && (
              <Button variant="ghost" size="sm" onClick={() => reopen(r)}>
                Reopen
              </Button>
            )}
          </div>
        </section>
      ))}
    </>
  );
}
