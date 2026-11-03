"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import { BadgeCheck, Copy, LogOut, Mail, Trash2, UserCog, UserPlus } from "lucide-react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { Badge, Button, Field, Input, Select, Switch } from "@/components/ui";
import { useToast } from "@/components/ui/Toast";
import { useContextMenu } from "@/components/ui/ContextMenu";
import { copyWithToast } from "@/lib/clipboard";
import { ProChip } from "@/components/plan/UpgradeSheet";
import { openUpgrade, upgradeOnPlanError, useGate } from "@/components/plan/usePlan";
import { relativeTime } from "../bits";
import { perSeat } from "../../../../convex/model/plans";
import { Panel, Row, errorText } from "./bits";

const ROLES = [
  { value: "admin", label: "Admin", hint: "Every form, plus members, plan, billing and settings" },
  { value: "editor", label: "Editor", hint: "Edits every form and reads its responses" },
  { value: "viewer", label: "Viewer", hint: "Reads every form and its responses" },
];

const PLAN_WORD = { free: "Free", core: "Core", pro: "Pro", business: "Business" } as const;

/** Settings → Members: everyone in the company being worked in. */
export function TeamSection() {
  const toast = useToast();
  const data = useQuery(api.team.overview, {});
  const waiting = useQuery(api.approvals.waiting, {});
  const invite = useMutation(api.team.invite);
  const setRole = useMutation(api.team.setRole);
  const remove = useMutation(api.team.remove);
  const setApprovals = useMutation(api.approvals.setEnabled);
  const approvals = useGate("approvals");
  const [emails, setEmails] = useState("");
  const [role, setNewRole] = useState("editor");
  const [busy, setBusy] = useState(false);
  const menu = useContextMenu();

  const chip = (feature: "approvals") => <ProChip feature={feature} onClick={() => openUpgrade({ feature })} />;
  const paid = data && data.plan !== "free";
  const seatPrice = data ? data.pricePerSeat.month : 0;

  type Member = NonNullable<typeof data>["members"][number];

  function changeRole(m: Member, r: string) {
    void setRole({ memberId: m._id, role: r as "admin" | "editor" | "viewer" }).then(() => toast("Role changed"));
  }

  async function removeMember(m: Member) {
    await remove({ memberId: m._id as Id<"teamMembers"> });
    toast(m.me ? `You left ${data?.company}` : `${m.email} removed`);
  }

  const memberMenu = (m: Member) =>
    menu(
      () => [
        ...(data?.canManage
          ? ROLES.filter((r) => r.value !== m.role).map((r) => ({
              label: `Make ${r.label}`,
              icon: <UserCog size={16} aria-hidden />,
              onSelect: () => changeRole(m, r.value),
            }))
          : []),
        { label: "Copy email", icon: <Copy size={16} aria-hidden />, divide: true, onSelect: () => copyWithToast(m.email, "Email copied", toast) },
        (data?.canManage || m.me) && {
          label: m.me ? "Leave" : "Remove",
          icon: m.me ? <LogOut size={16} aria-hidden /> : <Trash2 size={16} aria-hidden />,
          tone: "danger",
          divide: true,
          onSelect: () => removeMember(m),
        },
      ],
      { label: `Actions for ${m.name ?? m.email}`, title: m.name ?? m.email },
    );

  return (
    <>
      <Panel
        title={data ? `Members of ${data.company}` : "Members"}
        lede="Members work on every form in this company. People you invite to a single form are guests instead, and are free."
      >
        {data && (
          <p className="lf-seatnote" data-paid={paid ? "true" : undefined}>
            {paid && perSeat(data.plan)
              ? `${data.seats} ${data.seats === 1 ? "seat" : "seats"} on ${PLAN_WORD[data.plan]}, at $${seatPrice} a seat a month. Each member is a seat: the bill follows as people join and leave, prorated.`
              : paid
                ? `${PLAN_WORD[data.plan]} is one price for the company, however many members it has.`
                : `Free has no limit on members. Business is per seat, every member one; the other plans are one price for the company.`}
          </p>
        )}
        {data?.canManage && (
          <>
            <div className="lf-domainadd">
              <Field label="Email addresses" help="Separate several with commas.">
                <Input
                  value={emails}
                  placeholder="ravi@studionine.co, priya@studionine.co"
                  onChange={(e) => setEmails(e.target.value)}
                  icon={<Mail size={17} strokeWidth={1.8} aria-hidden />}
                />
              </Field>
              <Field label="Role">
                <Select
                  ariaLabel="Role"
                  value={role}
                  onChange={setNewRole}
                  options={ROLES.map((r) => ({ value: r.value, label: r.label }))}
                />
              </Field>
              <Button
                iconLeft={<UserPlus size={16} strokeWidth={1.8} aria-hidden />}
                disabled={!emails.trim() || busy}
                data-ask-spot="team.invite"
                onClick={async () => {
                  setBusy(true);
                  try {
                    const n = await invite({
                      emails: emails.split(/[,;\s]+/).filter(Boolean),
                      role: role as "admin" | "editor" | "viewer",
                    });
                    setEmails("");
                    toast(
                      n ? `Invited ${n} ${n === 1 ? "person" : "people"}` : "Everyone there is already a member",
                      paid && n ? { detail: `That adds ${n} ${n === 1 ? "seat" : "seats"} once they join.` } : undefined,
                    );
                  } catch (e) {
                    if (!upgradeOnPlanError(e)) toast(errorText(e, "Those invitations did not go out."));
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                {busy ? "Inviting…" : "Invite"}
              </Button>
            </div>
            <p className="lf-proprow-hint" style={{ margin: "10px 0 0" }}>
              {ROLES.map((r) => `${r.label}: ${r.hint.toLowerCase()}.`).join(" ")}
            </p>
          </>
        )}

        {data && (
          <div className="lf-rows" style={{ marginTop: 16 }}>
            <div className="lf-row" data-static="true">
              <span className="lf-row-main">
                <span className="lf-row-title">
                  {data.owner.name ?? data.owner.email}
                  {data.owner.me ? " (you)" : ""}
                </span>
                <span className="lf-row-meta">{data.owner.name && data.owner.email ? `${data.owner.email} · ` : ""}Owner</span>
              </span>
              <span className="lf-row-side">
                <Badge tone="neutral">Owner</Badge>
              </span>
            </div>
            {data.members.map((m) => (
              <div key={m._id} className="lf-row" data-static="true" {...memberMenu(m)}>
                <span className="lf-row-main">
                  <span className="lf-row-title">
                    {m.name ?? m.email}
                    {m.me ? " (you)" : ""}
                  </span>
                  <span className="lf-row-meta">
                    {m.name ? `${m.email} · ` : ""}
                    {m.status === "pending" ? `invited ${relativeTime(m.invitedAt)}` : `joined`}
                  </span>
                </span>
                <span className="lf-row-side" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  {m.status === "pending" && <Badge tone="warning">Invited</Badge>}
                  {data.canManage ? (
                    <div style={{ width: 130 }}>
                      <Select
                        ariaLabel={`Role for ${m.email}`}
                        size="sm"
                        value={m.role}
                        onChange={(r) => changeRole(m, r)}
                        options={ROLES.map((r) => ({ value: r.value, label: r.label }))}
                      />
                    </div>
                  ) : (
                    <Badge tone="neutral">{ROLES.find((r) => r.value === m.role)?.label}</Badge>
                  )}
                  {(data.canManage || m.me) && (
                    <Button
                      variant="ghost"
                      size="sm"
                      iconLeft={<Trash2 size={15} strokeWidth={1.8} aria-hidden />}
                      onClick={() => removeMember(m)}
                    >
                      {m.me ? "Leave" : "Remove"}
                    </Button>
                  )}
                </span>
              </div>
            ))}
          </div>
        )}
      </Panel>

      <Panel
        title="Approvals before publishing"
        lede="For this company: anyone who is not the owner or an Admin asks before a form goes live. The owner and Admins hear about it, and approving publishes it."
        aside={approvals.locked ? chip("approvals") : null}
      >
        <Row label="Require approval" hint={data?.approvals ? "On. Editors see “Ask for approval” instead of Publish." : "Off"}>
          <Switch
            checked={!!data?.approvals}
            label="Require approval"
            disabled={!data?.canManage}
            onChange={approvals.guard(async (enabled: boolean) => {
              try {
                await setApprovals({ enabled });
                toast(enabled ? "Approvals on" : "Approvals off");
              } catch (e) {
                if (!upgradeOnPlanError(e)) toast(errorText(e, "That did not save."));
              }
            })}
          />
        </Row>
        {(waiting ?? []).length > 0 && (
          <div className="lf-rows" style={{ marginTop: 12 }}>
            {waiting!.map((w) => (
              <Link key={w.formId} href={`/app/forms/${w.formId}`} className="lf-row">
                <span className="lf-row-main">
                  <span className="lf-row-title">{w.title}</span>
                  <span className="lf-row-meta">
                    {w.by} asked {relativeTime(w.at)}
                    {w.note ? `: “${w.note}”` : ""}
                  </span>
                </span>
                <span className="lf-row-side">
                  <Badge tone="warning">
                    <BadgeCheck size={13} strokeWidth={1.8} aria-hidden style={{ marginRight: 4 }} />
                    Waiting for you
                  </Badge>
                </span>
              </Link>
            ))}
          </div>
        )}
      </Panel>

    </>
  );
}
