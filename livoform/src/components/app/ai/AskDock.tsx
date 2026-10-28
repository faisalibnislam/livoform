"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { AskPopover } from "./AskPopover";
import { useAsk } from "./AskProvider";
import { AskCanvas, AskComposer, AskCredits, AskLimitModal, AskTarget, AskThread } from "./AskParts";
import { LivoformAiMark } from "@/components/brand/LivoformAiMark";
import { focusOnOpen } from "@/lib/viewport";

/**
 * Livoform AI, floating over every screen: a launcher in the corner whose chat
 * pops out above it. It reads the page that is open, and in a form it works
 * on that form. The launcher says what it can do here: the page's own hint,
 * or "Ask anything" away from a form.
 */
export function AskDock() {
  const ask = useAsk();
  const router = useRouter();
  const pathname = usePathname() ?? "";
  const search = useSearchParams();
  const inBuilder = /^\/app\/forms\/[^/]+/.test(pathname);
  const form = useQuery(api.forms.get, ask.formId && inBuilder ? { formId: ask.formId } : "skip");
  const hint = ask.hint ?? hintFor(pathname, search.get("tab"));

  // ?ai=open (the old Livoform AI page sends people here) opens it.
  const asked = search.get("ai") === "open";
  const { setDrawerOpen } = ask;
  useEffect(() => {
    if (!asked) return;
    setDrawerOpen(true);
    const q = new URLSearchParams(search.toString());
    q.delete("ai");
    router.replace(q.size ? `${pathname}?${q}` : pathname, { scroll: false });
  }, [asked, search, pathname, router, setDrawerOpen]);

  return (
    <>
      <button
        type="button"
        className="lf-ask-launch"
        aria-label={`Livoform AI ${hint}`}
        aria-expanded={ask.drawerOpen}
        data-open={ask.drawerOpen ? "true" : undefined}
        onClick={() => ask.setDrawerOpen(!ask.drawerOpen)}
      >
        <span className="lf-ask-launch-mark" aria-hidden>
          <LivoformAiMark size={36} mood={ask.mood} lively />
        </span>
        <span className="lf-ask-launch-label">
          <strong>Livoform AI</strong>
{" "}
          <span>{hint}</span>
        </span>
      </button>

      {ask.drawerOpen && (
        <AskPopover title="Livoform AI" onClose={() => ask.setDrawerOpen(false)} footer={<AskComposer autoFocus={focusOnOpen()} />}>
          <div className="lf-ask-drawer">
            <div className="lf-ask-drawer-head">
              {inBuilder ? (
                <span className="lf-ask-quiet">Working on {form?.title ?? "this form"}</span>
              ) : (
                <span className="lf-ask-hero-target">
                  <span className="lf-ask-quiet">Working on</span>
                  <AskTarget />
                </span>
              )}
              <span style={{ flex: 1 }} />
              <button type="button" className="lf-ask-link" onClick={ask.newChat} disabled={ask.busy}>
                New chat
              </button>
            </div>
            {ask.thread.length === 0 && (
              <p className="lf-ask-quiet" style={{ margin: 0 }}>
                {inBuilder
                  ? "I can see this page. Ask me about it, to add questions, rewrite them, write logic, pick a theme or read the responses."
                  : "I can see this page. Ask me how to do anything in Livoform and I will take you there, ask about this page, or describe a form and I will write it."}
              </p>
            )}
            <AskThread />
            <AskCanvas inline />
            <AskCredits compact />
          </div>
        </AskPopover>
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
