"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import { ArrowRight, CheckCheck, Mail, MailOpen, Megaphone, Settings2, X } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { Button, Drawer, EmptyState, IconButton, Segmented } from "@/components/ui";
import { useToast } from "@/components/ui/Toast";
import { openItems, useContextMenu } from "@/components/ui/ContextMenu";
import { relativeTime } from "./bits";

/**
 * The bell. Everything that happened that concerns this person - someone
 * added them to a form, replied to them, a form closed itself, responses came
 * in - plus announcements from Livoform. Opening a row marks it read.
 */

const DAY = 24 * 60 * 60 * 1000;

function dayOf(at: number, now: number) {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  if (at >= start.getTime()) return "Today";
  if (at >= start.getTime() - DAY) return "Yesterday";
  return "Earlier";
}

export function NotificationsDrawer({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const data = useQuery(api.inbox.list, {});
  const markRead = useMutation(api.inbox.markRead);
  const markUnread = useMutation(api.inbox.markUnread);
  const markAll = useMutation(api.inbox.markAllRead);
  const remove = useMutation(api.inbox.remove);
  const seeAnnouncement = useMutation(api.inbox.seeAnnouncement);
  const [show, setShow] = useState<"all" | "unread">("all");
  const [now] = useState(() => Date.now());
  const menu = useContextMenu();

  const items = (data?.items ?? []).filter((i) => (show === "unread" ? !i.read : true));
  const announcements = (data?.announcements ?? []).filter((a) => (show === "unread" ? !a.read : true));
  const unread = data?.unread ?? 0;

  const groups: { label: string; rows: typeof items }[] = [];
  for (const row of items) {
    const label = dayOf(row.at, now);
    const g = groups.find((x) => x.label === label);
    if (g) g.rows.push(row);
    else groups.push({ label, rows: [row] });
  }

  function open(row: (typeof items)[number]) {
    if (!row.read) void markRead({ ids: [row._id as Id<"inbox">] });
    if (row.href) {
      onClose();
      router.push(row.href);
    }
  }

  function toggleRead(row: (typeof items)[number]) {
    if (row.read) void markUnread({ id: row._id as Id<"inbox"> });
    else void markRead({ ids: [row._id as Id<"inbox">] });
  }

  const removeRow = (row: (typeof items)[number]) => void remove({ id: row._id as Id<"inbox"> });

  const rowMenu = (n: (typeof items)[number]) =>
    menu(
      () => [
        ...(n.href ? openItems(n.href, () => open(n), n.action ?? "Open") : []),
        {
          label: n.read ? "Mark as unread" : "Mark as read",
          icon: n.read ? <Mail size={16} aria-hidden /> : <MailOpen size={16} aria-hidden />,
          divide: !!n.href,
          onSelect: () => toggleRead(n),
        },
        { label: "Remove", icon: <X size={16} aria-hidden />, tone: "danger", divide: true, onSelect: () => removeRow(n) },
      ],
      { label: `Actions for ${n.title}`, title: n.title },
    );

  return (
    <Drawer title="Notifications" onClose={onClose}>
      <div className="lf-bell-head">
        <Button
          variant="ghost"
          size="sm"
          disabled={!unread}
          iconLeft={<CheckCheck size={15} strokeWidth={1.8} aria-hidden />}
          onClick={async () => {
            await markAll({});
            toast("All caught up");
          }}
        >
          Mark all read
        </Button>
        <span className="lf-section-spacer" />
        <Button
          variant="ghost"
          size="sm"
          iconLeft={<Settings2 size={15} strokeWidth={1.8} aria-hidden />}
          onClick={() => {
            onClose();
            router.push("/app/settings?tab=notifications");
          }}
        >
          Settings
        </Button>
      </div>

      <div style={{ marginBottom: 14 }}>
        <Segmented
          size="sm"
          ariaLabel="Which notifications"
          value={show}
          onChange={setShow}
          options={[
            { value: "all", label: "All" },
            { value: "unread", label: unread ? `Unread · ${unread}` : "Unread" },
          ]}
        />
      </div>

      {announcements.map((a) => (
        <div key={a._id} className="lf-bell-news" data-read={a.read ? "true" : undefined}>
          <span className="lf-bell-news-mark" aria-hidden>
            <Megaphone size={16} strokeWidth={1.8} />
          </span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span className="lf-bell-kicker">From Livoform · {relativeTime(a.at)}</span>
            <span className="lf-bell-title">{a.title}</span>
            <span className="lf-bell-body">{a.body}</span>
          </span>
          {!a.read && (
            <IconButton
              tip
              label="Got it"
              onClick={() => void seeAnnouncement({ announcementId: a._id as Id<"announcements"> })}
            >
              <X size={15} strokeWidth={1.8} aria-hidden />
            </IconButton>
          )}
        </div>
      ))}

      {data && items.length === 0 && announcements.length === 0 ? (
        <EmptyState
          title={show === "unread" ? "You're all caught up" : "Nothing yet"}
          description={
            show === "unread"
              ? "Everything here has been read."
              : "Invitations, comments and replies, new responses and changes to your forms show up here."
          }
        />
      ) : (
        groups.map((g) => (
          <div key={g.label} className="lf-bell-group">
            <div className="lf-bell-day">{g.label}</div>
            {g.rows.map((n) => (
              <div key={n._id} className="lf-bell-row" data-read={n.read ? "true" : undefined} {...rowMenu(n)}>
                <button type="button" className="lf-bell-dot" onClick={() => toggleRead(n)} aria-label={n.read ? "Mark as unread" : "Mark as read"} title={n.read ? "Mark as unread" : "Mark as read"}>
                  <span className="lf-bell-pip" data-on={n.read ? undefined : "true"} aria-hidden />
                </button>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <button type="button" className="lf-bell-open" onClick={() => open(n)} disabled={!n.href && n.read}>
                    <span className="lf-bell-title">{n.title}</span>
                    {n.body && <span className="lf-bell-body">{n.body}</span>}
                    <span className="lf-bell-when">{relativeTime(n.at)}</span>
                  </button>
                  {n.href && (
                    <Button
                      variant="ghost"
                      size="sm"
                      iconRight={<ArrowRight size={14} strokeWidth={1.8} aria-hidden />}
                      onClick={() => open(n)}
                    >
                      {n.action ?? "Open"}
                    </Button>
                  )}
                </span>
                <IconButton tip label="Remove" onClick={() => removeRow(n)}>
                  <X size={15} strokeWidth={1.8} aria-hidden />
                </IconButton>
              </div>
            ))}
          </div>
        ))
      )}
    </Drawer>
  );
}
