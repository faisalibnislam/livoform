"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "convex/react";
import { Maximize2, Minimize2 } from "lucide-react";
import { api } from "../../../../convex/_generated/api";
import { Drawer } from "@/components/ui";
import { useAsk } from "./AskProvider";
import { AskCanvas, AskComposer, AskCredits, AskLimitModal, AskTarget, AskThread } from "./AskParts";
import { FormkitAiMark } from "@/components/brand/FormkitAiMark";

/**
 * Formkit AI, floating over every screen: a launcher in the corner that opens
 * the conversation in a side drawer, which widens for building and long
 * answers. It reads the page that is open, and in a form it works on that
 * form. The launcher says what it can do here: the page's own hint, or
 * "Ask anything" away from a form.
 */
export function AskDock() {
  const ask = useAsk();
  const router = useRouter();
  const pathname = usePathname() ?? "";
  const search = useSearchParams();
  const inBuilder = /^\/app\/forms\/[^/]+/.test(pathname);
  const form = useQuery(api.forms.get, ask.formId && inBuilder ? { formId: ask.formId } : "skip");
  const hint = ask.hint ?? hintFor(pathname, search.get("tab"));

  // ?ai=open (the old Formkit AI page sends people here) opens it wide.
  const asked = search.get("ai") === "open";
  const { setDrawerOpen, setExpanded } = ask;
  useEffect(() => {
    if (!asked) return;
    setExpanded(true);
    setDrawerOpen(true);
    const q = new URLSearchParams(search.toString());
    q.delete("ai");
    router.replace(q.size ? `${pathname}?${q}` : pathname, { scroll: false });
  }, [asked, search, pathname, router, setDrawerOpen, setExpanded]);

  return (
    <>
      {!ask.drawerOpen && (
        <button
          type="button"
          className="fk-ask-launch"
          aria-label={`Formkit AI: ${hint}`}
          onClick={() => ask.setDrawerOpen(true)}
        >
          <span className="fk-ask-launch-mark" aria-hidden>
            <FormkitAiMark size={36} />
          </span>
          <span className="fk-ask-launch-label">
            <strong>Formkit AI</strong>
            <span>{hint}</span>
          </span>
        </button>
      )}

      {ask.drawerOpen && (
        <Drawer
          title="Formkit AI"
          wide={ask.expanded}
          onClose={() => ask.setDrawerOpen(false)}
          footer={<AskComposer autoFocus />}
        >
          <div className="fk-ask-drawer">
            <div className="fk-ask-drawer-head">
              {inBuilder ? (
                <span className="fk-ask-quiet">Working on {form?.title ?? "this form"}</span>
              ) : (
                <span className="fk-ask-hero-target">
                  <span className="fk-ask-quiet">Working on</span>
                  <AskTarget />
                </span>
              )}
              <span style={{ flex: 1 }} />
              <button type="button" className="fk-ask-link" onClick={ask.newChat} disabled={ask.busy}>
                New chat
              </button>
              <button type="button" className="fk-ask-link" onClick={() => ask.setExpanded(!ask.expanded)}>
                {ask.expanded ? (
                  <>
                    <Minimize2 size={13} strokeWidth={1.8} aria-hidden /> Narrower
                  </>
                ) : (
                  <>
                    <Maximize2 size={13} strokeWidth={1.8} aria-hidden /> Expand
                  </>
                )}
              </button>
            </div>
            {ask.thread.length === 0 && (
              <p className="fk-ask-quiet" style={{ margin: 0 }}>
                {inBuilder
                  ? "I can see this page. Ask me about it, to add questions, rewrite them, write logic, pick a theme or read the responses."
                  : "I can see this page. Ask me about it or to do something here, describe a form and I will write it, or pick one of yours to change."}
              </p>
            )}
            <AskThread />
            <AskCanvas inline />
            <AskCredits compact />
          </div>
        </Drawer>
      )}

      <AskLimitModal />
    </>
  );
}

/** The launcher's line on pages that do not set their own. */
function hintFor(pathname: string, tab: string | null) {
  if (/^\/app\/forms\/[^/]+/.test(pathname)) {
    if (tab === "design") return "Change how it looks";
    if (tab === "logic") return "Write a rule";
    return "Ask about this form";
  }
  if (pathname === "/app") return "Ask about your forms";
  if (pathname.startsWith("/app/forms")) return "Find or change a form";
  if (pathname.startsWith("/app/templates")) return "Find a template";
  if (pathname.startsWith("/app/settings")) return "Ask about your account";
  return "Ask anything";
}
