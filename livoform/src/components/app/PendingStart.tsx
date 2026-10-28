"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { keepStart, takeStart } from "@/lib/pendingStart";
import { useAsk } from "./ai/AskProvider";

/**
 * Someone signed up wanting a template or a form they described (on a
 * template page, the landing page or Livoform AI on the website): on reaching
 * the app, a template becomes their first form, and a description goes to
 * Livoform AI to build.
 */
export function PendingStart() {
  const router = useRouter();
  const ask = useAsk();
  const create = useMutation(api.forms.create);
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    const start = takeStart();
    if (!start) return;
    done.current = true;
    if ("template" in start) {
      create({ templateSlug: start.template })
        .then((formId) => router.push(`/app/forms/${formId}`))
        .catch(() => {});
      return;
    }
    // After the first paint, so the app is on screen behind Livoform AI.
    let fired = false;
    const t = window.setTimeout(() => {
      fired = true;
      ask.setDrawerOpen(true);
      void ask.send(start.prompt);
    }, 400);
    return () => {
      window.clearTimeout(t);
      // Gone before it ran (React mounts twice in development): keep it for next time.
      if (!fired) {
        done.current = false;
        keepStart(start);
      }
    };
  }, [ask, create, router]);
  return null;
}
