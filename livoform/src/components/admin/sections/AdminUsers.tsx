"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import { PLANS, type PlanId } from "../../../../convex/model/plans";
import { Copy, Eye, Search, X } from "lucide-react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { Badge, Button, EmptyState, Field, Input, PillTabs, Segmented, Select, Switch, Textarea } from "@/components/ui";
import { NumberField } from "@/components/ui/NumberField";
import { useToast } from "@/components/ui/Toast";
import { openItems, useContextMenu } from "@/components/ui/ContextMenu";
import { copyWithToast } from "@/lib/clipboard";
import { fullTime, relativeTime } from "@/components/app/bits";
import { CursorPager, useCursorPages } from "./CursorPager";

/**
 * Users. A filtered, paged list - a table on a wide screen, cards on a narrow
 * one - and a side panel for whoever is open: their numbers, Livoform AI,
 * a message into their bell, the emails Livoform sent them, their standing, and
 * deletion, which asks for their email typed out because it destroys every
 * form and response they own.
 *
 * Filters and the open person live in the address, so another section can
 * link straight to "suspended users" or to one person.
 */
type Status = "all" | "active" | "suspended" | "staff";
type Ai = "all" | "on" | "off";
type PlanFilter = "all" | "free" | "core" | "pro" | "business" | "paying" | "comped";

export function AdminUsers({ permissions }: { permissions: string[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const [term, setTerm] = useState("");

  const status = (params.get("status") as Status | null) ?? "all";
  const ai = (params.get("ai") as Ai | null) ?? "all";
  const plan = (params.get("plan") as PlanFilter | null) ?? "all";
  const open = params.get("open") as Id<"users"> | null;

  const hrefFor = (next: Record<string, string | null>) => {
    const q = new URLSearchParams(params.toString());
    q.set("section", "users");
    for (const [k, val] of Object.entries(next)) {
      if (val === null || val === "all") q.delete(k);
      else q.set(k, val);
    }
    return `/admin?${q}`;
  };
  const setParam = (next: Record<string, string | null>) => router.replace(hrefFor(next), { scroll: false });

  const pages = useCursorPages(JSON.stringify([term, status, ai, plan]));
  const data = useQuery(api.admin.usersPage, { search: term || undefined, status, ai, plan, cursor: pages.cursor });
  const menu = useContextMenu();
  const toast = useToast();
  const userMenu = (u: { _id: string; name?: string | null; email?: string | null }) =>
    menu(
      () => [
        ...openItems(hrefFor({ open: u._id }), () => setParam({ open: u._id })),
        u.email && {
          label: "Copy email",
          icon: <Copy size={16} aria-hidden />,
          divide: true,
          onSelect: () => copyWithToast(u.email!, "Email copied", toast),
        },
      ],
      { label: `Actions for ${u.name || u.email}`, title: u.name || u.email || undefined },
    );
  const filtered = Boolean(term) || status !== "all" || ai !== "all" || plan !== "all";

  return (
    <>
      <div className="lf-panel" data-pad="tight">
        <div className="lf-toolbar" style={{ flexWrap: "wrap" }}>
          <PillTabs
            ariaLabel="Standing"
            value={status}
            onChange={(v) => {
              setParam({ status: v });
            }}
            tabs={[
              { value: "all", label: "Everyone" },
              { value: "active", label: "Active" },
              { value: "suspended", label: "Suspended" },
              { value: "staff", label: "Staff" },
            ]}
          />
          <Select
            size="sm"
            ariaLabel="Livoform AI"
            value={ai}
            onChange={(v) => {
              setParam({ ai: v });
            }}
            options={[
              { value: "all", label: "AI: everyone" },
              { value: "on", label: "AI: on" },
              { value: "off", label: "AI: off" },
            ]}
          />
          <Select
            size="sm"
            ariaLabel="Plan"
            value={plan}
            onChange={(v) => {
              setParam({ plan: v });
            }}
            options={[
              { value: "all", label: "Plan: all" },
              { value: "free", label: "Free" },
              { value: "pro", label: "Pro" },
              { value: "business", label: "Business" },
              { value: "paying", label: "Paying" },
              { value: "comped", label: "Given free" },
            ]}
          />
          <span className="lf-toolbar-spacer" />
          <Input
            value={term}
            onChange={(e) => {
              setTerm(e.target.value);
            }}
            placeholder="Search by name, email or link"
            icon={<Search size={17} strokeWidth={1.8} aria-hidden />}
            style={{ width: 260 }}
          />
          {filtered && (
            <Button
              variant="ghost"
              size="sm"
              iconLeft={<X size={15} strokeWidth={1.8} aria-hidden />}
              onClick={() => {
                setTerm("");
                  setParam({ status: null, ai: null, plan: null });
              }}
            >
              Clear filters
            </Button>
          )}
        </div>
      </div>

      <div className="lf-resp-layout">
        <section className="lf-panel" data-pad="none">
          {data && data.rows.length === 0 && !data.next && !pages.canBack ? (
            <div style={{ padding: 24 }}>
              <EmptyState title="Nobody matches" description={filtered ? "Clear the filters, or try a shorter search." : "No accounts yet."} />
            </div>
          ) : (
            <>
              <table className="lf-admin-table">
                <thead>
                  <tr>
                    <th scope="col">User</th>
                    <th scope="col">Plan</th>
                    <th scope="col">Forms</th>
                    <th scope="col">Responses</th>
                    <th scope="col">Status</th>
                    <th scope="col">AI</th>
                    <th scope="col">Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.rows ?? []).map((u) => (
                    <tr
                      key={u._id}
                      data-on={open === u._id ? "true" : undefined}
                      tabIndex={0}
                      onClick={() => setParam({ open: u._id })}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") setParam({ open: u._id });
                      }}
                      {...userMenu(u)}
                    >
                      <td>
                        {u.name || u.email}
                        <span className="lf-admin-sub">{u.email}</span>
                      </td>
                      <td>
                        <PlanBadge plan={u.plan} />
                      </td>
                      <td>{u.forms.toLocaleString()}{u.formsMore ? "+" : ""}</td>
                      <td>{u.responses.toLocaleString()}</td>
                      <td>
                        <Standing u={u} />
                      </td>
                      <td>{u.ai.allowed ? `${u.ai.used} of ${u.ai.limit}` : "Off"}</td>
                      <td>{relativeTime(u.joinedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="lf-rows lf-admin-cards">
                {(data?.rows ?? []).map((u) => (
                  <button
                    key={u._id}
                    type="button"
                    className="lf-row"
                    onClick={() => setParam({ open: u._id })}
                    style={open === u._id ? { background: "var(--blue-50)" } : undefined}
                    {...userMenu(u)}
                  >
                    <span className="lf-row-main">
                      <span className="lf-row-title">{u.name || u.email}</span>
                      <span className="lf-row-meta">
                        {u.forms}{u.formsMore ? "+" : ""} forms · {u.responses} responses · {u.ai.allowed ? `AI ${u.ai.used}/${u.ai.limit}` : "AI off"}
                      </span>
                    </span>
                    <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
                      <PlanBadge plan={u.plan} />
                      <Standing u={u} />
                    </span>
                  </button>
                ))}
              </div>

              {data && (
                <CursorPager pages={pages} shown={data.rows.length} next={data.next} total={data.total} labels={["Newer", "Older"]} />
              )}
            </>
          )}
        </section>

        <aside className="lf-panel" style={{ position: "sticky", top: 24 }}>
          {open ? (
            <UserPanel key={open} userId={open} permissions={permissions} onClosed={() => setParam({ open: null })} />
          ) : (
            <p style={{ margin: 0, fontSize: 14, color: "var(--color-text-tertiary)" }}>
              Pick somebody and their account opens here.
            </p>
          )}
        </aside>
      </div>
    </>
  );
}

type Row = { staffRole: string | null; deactivatedAt: number | null };

function Standing({ u }: { u: Row }) {
  if (u.staffRole) return <Badge tone="info">{u.staffRole}</Badge>;
  if (u.deactivatedAt) return <Badge tone="error">Suspended</Badge>;
  return <Badge tone="success">Active</Badge>;
}

function UserPanel({
  userId,
  permissions,
  onClosed,
}: {
  userId: Id<"users">;
  permissions: string[];
  onClosed: () => void;
}) {
  const toast = useToast();
  const router = useRouter();
  const current = useQuery(api.admin.user, { userId });
  const mail = useQuery(api.admin.mail, { userId, limit: 5 });
  const setStanding = useMutation(api.admin.setStanding);
  const deleteUser = useMutation(api.admin.deleteUser);
  const setAiAccess = useMutation(api.admin.setAiAccess);
  const compPlan = useMutation(api.billing.compPlan);
  const message = useMutation(api.admin.messageUser);
  const [confirm, setConfirm] = useState("");
  const [note, setNote] = useState({ title: "", body: "" });
  const [limit, setLimit] = useState<string | null>(null);

  if (current === undefined) return null;
  if (current === null) return <p className="lf-admin-quiet">That account no longer exists.</p>;

  const can = (p: string) => permissions.includes(p);

  return (
    <>
      <h3 style={{ marginBottom: 2 }}>{current.name || current.email}</h3>
      <p className="lf-panel-lede">
        {current.email} · joined {fullTime(current.joinedAt)}
        {current.handle ? ` · livoform.com/${current.handle}` : ""}
      </p>

      <div className="lf-admin-stats">
        <div>
          <strong>{current.forms.toLocaleString()}{current.formsMore ? "+" : ""}</strong>
          <span>Forms</span>
        </div>
        <div>
          <strong>{current.responses.toLocaleString()}</strong>
          <span>Responses</span>
        </div>
        <div>
          <strong>{current.ai.allowed ? `${current.ai.used}/${current.ai.limit}` : "Off"}</strong>
          <span>AI this month</span>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {can("users.view") && (
          <div>
            <Button
              variant="secondary"
              size="sm"
              iconLeft={<Eye size={15} strokeWidth={1.8} aria-hidden />}
              onClick={() =>
                window.open(
                  `/app?viewAs=${current._id}&who=${encodeURIComponent(current.name || current.email || "")}`,
                  "_blank",
                  "noopener",
                )
              }
            >
              Open support view
            </Button>
          </div>
        )}

        {can("billing") && (
          <div className="lf-admin-block">
            <div className="lf-admin-row">
              <span style={{ flex: 1 }}>
                Plan: {PLANS[current.plan.id as PlanId].name}
                <span className="lf-admin-sub" style={{ whiteSpace: "normal" }}>
                  {current.plan.comp
                    ? "Given free of charge from this console."
                    : current.plan.billed
                      ? `Paying through Polar, ${current.plan.interval === "year" ? "yearly" : "monthly"} · ${current.plan.status ?? "active"}${
                          current.plan.endsAt ? ` · ends ${new Date(current.plan.endsAt).toLocaleDateString("en-US", { dateStyle: "medium" })}` : ""
                        }`
                      : "Not paying."}
                </span>
              </span>
            </div>
            <Field
              label="Give their personal company a plan free"
              help="Wins over anything they pay for, with no end date. For other companies, end dates and notes, use Companies."
            >
              <Segmented
                ariaLabel="Plan given free of charge"
                size="sm"
                value={(current.plan.comp ?? "none") as "none" | "pro" | "business"}
                onChange={async (next) => {
                  await compPlan({ userId: current._id, plan: next === "none" ? null : next });
                  toast(next === "none" ? "Free plan ended" : `${PLANS[next].name} given free of charge`, {
                    detail: current.name || current.email,
                  });
                }}
                options={[
                  { value: "none", label: "None" },
                  { value: "pro", label: "Pro" },
                  { value: "business", label: "Business" },
                ]}
              />
            </Field>
            <div>
              <Button variant="ghost" size="sm" onClick={() => router.push(`/admin?section=companies&owner=${current._id}`)}>
                Their companies
              </Button>
            </div>
          </div>
        )}

        {can("ai.access") && (
          <div className="lf-admin-block">
            <div className="lf-admin-row">
              <span style={{ flex: 1 }}>Livoform AI</span>
              <Switch
                checked={current.ai.allowed}
                label="Livoform AI for this account"
                onChange={async (on) => {
                  await setAiAccess({ userId: current._id, enabled: on });
                  toast(on ? "Livoform AI turned on" : "Livoform AI turned off", {
                    detail: on ? "It appears in their app straight away." : "Every AI surface disappears from their app.",
                  });
                }}
              />
            </div>
            {current.ai.allowed && (
              <>
                <Field label="Monthly limit" help={`${current.ai.used} used this month.`}>
                  <div style={{ display: "flex", gap: 8 }}>
                    <NumberField
                      min={0}
                      value={limit ?? String(current.ai.limit)}
                      onChange={(e) => setLimit(e.target.value)}
                      onBlur={async () => {
                        if (limit === null || Number(limit) === current.ai.limit || limit === "") return setLimit(null);
                        await setAiAccess({ userId: current._id, limitOverride: Math.max(0, Number(limit)) });
                        setLimit(null);
                        toast(`Their limit is now ${limit} a month`);
                      }}
                      style={{ maxWidth: 120 }}
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={async () => {
                        await setAiAccess({ userId: current._id, useDefault: true });
                        setLimit(null);
                        toast("Back on the platform default");
                      }}
                    >
                      Use default
                    </Button>
                  </div>
                </Field>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={async () => {
                      await setAiAccess({ userId: current._id, grant: 5 });
                      toast("Five extra credits granted", { detail: "They are told in their bell." });
                    }}
                  >
                    Grant 5 extra
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={async () => {
                      await setAiAccess({ userId: current._id, resetUsage: true });
                      toast("This month's usage reset");
                    }}
                  >
                    Reset usage
                  </Button>
                </div>
              </>
            )}
          </div>
        )}

        {can("support") && (
          <div className="lf-admin-block">
            <h4>Message them</h4>
            <Input
              inputSize="sm"
              placeholder="Subject"
              value={note.title}
              onChange={(e) => setNote((n) => ({ ...n, title: e.target.value }))}
            />
            <Textarea
              rows={3}
              placeholder="It arrives in their bell, from Livoform."
              value={note.body}
              onChange={(e) => setNote((n) => ({ ...n, body: e.target.value }))}
            />
            <div>
              <Button
                size="sm"
                disabled={!note.title.trim() || !note.body.trim()}
                onClick={async () => {
                  await message({ userId: current._id, title: note.title, body: note.body });
                  setNote({ title: "", body: "" });
                  toast("Sent", { detail: "It is in their bell now." });
                }}
              >
                Send message
              </Button>
            </div>
          </div>
        )}

        <div className="lf-admin-block">
          <h4>Their emails</h4>
          {mail && mail.length === 0 ? (
            <p className="lf-admin-quiet" style={{ margin: 0 }}>Nothing sent to them in the last 30 days.</p>
          ) : (
            (mail ?? []).map((m) => (
              <div key={m._id} className="lf-admin-row" style={{ fontSize: 13.5 }}>
                <span style={{ flex: 1, minWidth: 0 }}>
                  {m.subject}
                  <span className="lf-admin-sub">
                    {m.kind} · {relativeTime(m.at)}
                  </span>
                </span>
                <Badge tone={m.state === "sent" ? "success" : "error"}>{m.state === "sent" ? "Sent" : "Failed"}</Badge>
              </div>
            ))
          )}
          <div>
            <Button variant="ghost" size="sm" onClick={() => router.push(`/admin?section=mail&user=${current._id}`)}>
              All their emails
            </Button>
          </div>
        </div>

        {can("users.suspend") && !current.staffRole && (
          <div className="lf-admin-block">
            <div className="lf-admin-row">
              <span style={{ flex: 1 }}>
                {current.deactivatedAt ? "Suspended" : "Active"}
                <span className="lf-admin-sub">
                  {current.deactivatedAt ? "They cannot sign in. Their forms stay as they are." : "They can sign in and use Livoform."}
                </span>
              </span>
              <Button
                variant={current.deactivatedAt ? "primary" : "secondary"}
                size="sm"
                onClick={async () => {
                  const suspend = !current.deactivatedAt;
                  await setStanding({ userId: current._id, deactivated: suspend });
                  toast(suspend ? "Account suspended" : "Account reactivated", {
                    detail: suspend ? "Their forms keep collecting; they cannot sign in." : "They can sign in again.",
                  });
                }}
              >
                {current.deactivatedAt ? "Reactivate" : "Suspend"}
              </Button>
            </div>
          </div>
        )}

        {can("users.delete") && !current.staffRole && (
          <div className="lf-note" data-tone="danger" style={{ display: "block" }}>
            <p style={{ margin: "0 0 10px" }}>
              Deleting destroys {current.forms}{current.formsMore ? "+" : ""} forms and {current.responses} responses. There is no bin and no undo.
              Type <strong>{current.email}</strong> to confirm.
            </p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <Input
                inputSize="sm"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder={current.email}
                style={{ flex: 1, minWidth: 180 }}
              />
              <Button
                variant="destructive"
                size="sm"
                disabled={confirm !== current.email}
                onClick={async () => {
                  await deleteUser({ userId: current._id, confirm });
                  toast("Account deleted");
                  onClosed();
                }}
              >
                Delete user
              </Button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

/** Free, Pro or Business - with how it is paid, or that staff gave it. */
function PlanBadge({ plan }: { plan: { id: "free" | "core" | "pro" | "business"; comp: string | null; interval: string | null; status: string | null } }) {
  const name = { free: "Free", core: "Core", pro: "Pro", business: "Business" }[plan.id];
  const how = plan.id === "free" ? null : plan.comp ? "given" : plan.interval === "year" ? "yearly" : "monthly";
  return (
    <span className="lf-planbadge" data-plan={plan.id} title={plan.status ? `Polar: ${plan.status}` : undefined}>
      {name}
      {how && <span>{how}</span>}
    </span>
  );
}
