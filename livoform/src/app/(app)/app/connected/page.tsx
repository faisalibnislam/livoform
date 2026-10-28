"use client";

import { Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { PROVIDERS, type ProviderId } from "../../../../../convex/model/providers";
import { BrandLogo, type Brand } from "@/components/brand/BrandLogo";

const BRAND: Record<string, Brand> = { gsheets: "sheets", notion: "notion", airtable: "airtable", hubspot: "hubspot" };

/**
 * Where an app's sign-in lands: it opened in its own tab from Settings →
 * Connections, which carries on by itself once the account is connected.
 * This tab says how it went and, having been opened for this, closes itself.
 */
function Connected() {
  const said = useSearchParams().get("connected") ?? "";
  const provider = (said in PROVIDERS ? said : null) as ProviderId | null;
  const ok = !!provider;
  const name = provider ? PROVIDERS[provider].label : "the app";

  useEffect(() => {
    if (!ok || !window.opener) return;
    const t = window.setTimeout(() => window.close(), 1600);
    return () => window.clearTimeout(t);
  }, [ok]);

  const message = ok
    ? { title: `Connected to ${name}`, body: "You can close this tab. Livoform carries on in the tab you came from." }
    : said === "cancelled"
      ? { title: "Nothing was connected", body: "The sign-in was cancelled. Close this tab and try again from Livoform when you are ready." }
      : said === "expired"
        ? { title: "That sign-in ran out of time", body: "Close this tab and start again from Settings → Connections." }
        : { title: "That did not connect", body: "Close this tab and try again from Settings → Connections." };

  return (
    <section className="lf-panel" style={{ maxWidth: 520, margin: "40px auto", display: "flex", flexDirection: "column", gap: 10 }}>
      {provider && <BrandLogo brand={BRAND[PROVIDERS[provider].kind] ?? "webhook"} size={36} />}
      <h2 style={{ margin: 0 }}>{message.title}</h2>
      <p className="lf-panel-lede" style={{ margin: 0 }}>
        {message.body}
      </p>
    </section>
  );
}

export default function ConnectedPage() {
  return (
    <Suspense>
      <Connected />
    </Suspense>
  );
}
