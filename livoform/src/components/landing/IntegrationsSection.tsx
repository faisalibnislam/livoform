import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, Code } from "lucide-react";
import { BrandLogo, StripeWordmark } from "@/components/brand/BrandLogo";
import { planText } from "@/lib/planCopy";

/**
 * The landing page's integrations: the tools a response can go to, each with
 * its own mark and a link to its page, in one row of logos that scrolls
 * sideways and pauses on hover. Static, so it renders on the server.
 */

type Tool = { name: string; href: string; mark: ReactNode };

const TOOLS: Tool[] = [
  { name: "Google Sheets", href: "/integrations/google-sheets", mark: <BrandLogo brand="sheets" size={26} /> },
  { name: "Slack", href: "/integrations/slack", mark: <BrandLogo brand="slack" size={26} /> },
  { name: "Notion", href: "/integrations/notion", mark: <BrandLogo brand="notion" size={26} /> },
  { name: "Stripe", href: "/integrations/stripe", mark: <StripeWordmark height={22} /> },
  { name: "Airtable", href: "/integrations/airtable", mark: <BrandLogo brand="airtable" size={26} /> },
  { name: "Discord", href: "/integrations/discord", mark: <BrandLogo brand="discord" size={26} /> },
  { name: "HubSpot", href: "/integrations/hubspot", mark: <BrandLogo brand="hubspot" size={26} /> },
  { name: "Claude", href: "/integrations/chatgpt-claude", mark: <BrandLogo brand="claude" size={24} /> },
  { name: "Microsoft Teams", href: "/integrations/microsoft-teams", mark: <BrandLogo brand="teams" size={26} /> },
  { name: "ChatGPT", href: "/integrations/chatgpt-claude", mark: <BrandLogo brand="chatgpt" size={24} /> },
  { name: "Webhooks", href: "/integrations/webhooks", mark: <BrandLogo brand="webhook" size={26} /> },
  { name: "The API", href: "/api-docs", mark: <Code size={24} strokeWidth={1.8} aria-hidden /> },
];

function Row({ copy }: { copy?: boolean }) {
  return (
    <ul className="lf-ig-row" aria-hidden={copy || undefined}>
      {TOOLS.map((t) => (
        <li key={t.name}>
          <Link href={t.href} className="lf-ig-tool" tabIndex={copy ? -1 : undefined}>
            <span className="lf-ig-mark" data-wide={t.name === "Stripe" || undefined}>
              {t.mark}
            </span>
            <span className="lf-ig-name">
              <b>{t.name}</b>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** `core` is whether Core is on sale, for the plan connections are on. */
export function IntegrationsSection({ core }: { core: boolean }) {
  return (
    <section id="integrations" className="lf-ig" aria-labelledby="ig-title">
      <div className="lf-ig-head">
        <span className="lf-more-kicker">Integrations</span>
        <h2 id="ig-title" className="lf-lp-h2">
          Send every response to the tools you already use.
        </h2>
        <p className="lf-lp-lede">
          Each response reaches your sheet, your CRM or your team&rsquo;s channel the moment it is sent. Connections
          are on {planText("{plan:connect.sheets}", core)}; the API and AI assistants are on every plan.
        </p>
      </div>

      {/* One row of logos that scrolls sideways and stops while the pointer (or focus) is on it.
          The second copy makes the loop seamless and is hidden from screen readers and the keyboard. */}
      <div className="lf-ig-marquee">
        <div className="lf-ig-track">
          <Row />
          <Row copy />
        </div>
      </div>

      <div className="lf-ig-cta">
        <Link href="/integrations" className="lf-pill lf-pill-dark lf-pill-md">
          See every integration <ArrowRight size={17} strokeWidth={1.8} aria-hidden />
        </Link>
      </div>
    </section>
  );
}
