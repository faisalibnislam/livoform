import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, Bot, Code } from "lucide-react";
import { BrandLogo, StripeWordmark } from "@/components/brand/BrandLogo";

/**
 * The landing page's integrations: the tools a response can go to, each with
 * its own mark and a link to its page. Static, so it renders on the server.
 */

type Tool = { name: string; href: string; mark: ReactNode; plan: "Pro" | "Every plan" };

const GROUPS: { title: string; tools: Tool[] }[] = [
  {
    title: "Sheets, databases and CRM",
    tools: [
      { name: "Google Sheets", href: "/integrations/google-sheets", mark: <BrandLogo brand="sheets" size={26} />, plan: "Pro" },
      { name: "Notion", href: "/integrations/notion", mark: <BrandLogo brand="notion" size={26} />, plan: "Pro" },
      { name: "Airtable", href: "/integrations/airtable", mark: <BrandLogo brand="airtable" size={26} />, plan: "Pro" },
      { name: "HubSpot", href: "/integrations/hubspot", mark: <BrandLogo brand="hubspot" size={26} />, plan: "Pro" },
    ],
  },
  {
    title: "Team chat",
    tools: [
      { name: "Slack", href: "/integrations/slack", mark: <BrandLogo brand="slack" size={26} />, plan: "Pro" },
      { name: "Discord", href: "/integrations/discord", mark: <BrandLogo brand="discord" size={26} />, plan: "Pro" },
      { name: "Microsoft Teams", href: "/integrations/microsoft-teams", mark: <BrandLogo brand="teams" size={26} />, plan: "Pro" },
    ],
  },
  {
    title: "Payments",
    tools: [{ name: "Stripe", href: "/integrations/stripe", mark: <StripeWordmark height={22} />, plan: "Pro" }],
  },
  {
    title: "Your code and AI assistants",
    tools: [
      { name: "Webhooks", href: "/integrations/webhooks", mark: <BrandLogo brand="webhook" size={26} />, plan: "Pro" },
      { name: "The API", href: "/api-docs", mark: <Code size={24} strokeWidth={1.8} aria-hidden />, plan: "Every plan" },
      {
        name: "Claude and ChatGPT",
        href: "/integrations/chatgpt-claude",
        mark: <Bot size={24} strokeWidth={1.8} aria-hidden />,
        plan: "Every plan",
      },
    ],
  },
];

export function IntegrationsSection() {
  return (
    <section id="integrations" className="fk-ig" aria-labelledby="ig-title">
      <div className="fk-ig-head">
        <span className="fk-more-kicker">Integrations</span>
        <h2 id="ig-title" className="fk-lp-h2">
          Every response, in the tools you already use.
        </h2>
        <p className="fk-lp-lede">
          Each response reaches your sheet, your CRM or your team&rsquo;s channel the moment it is sent. Connections
          are on Pro; the API and AI assistants are on every plan.
        </p>
      </div>

      <div className="fk-ig-groups">
        {GROUPS.map((g) => (
          <div key={g.title} className="fk-ig-group">
            <h3 className="fk-ig-group-title">{g.title}</h3>
            <ul className="fk-ig-tools">
              {g.tools.map((t) => (
                <li key={t.name}>
                  <Link href={t.href} className="fk-ig-tool">
                    <span className="fk-ig-mark" data-wide={t.name === "Stripe" || undefined}>
                      {t.mark}
                    </span>
                    <span className="fk-ig-name">
                      <b>{t.name}</b>
                      <small>{t.plan}</small>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="fk-ig-cta">
        <Link href="/integrations" className="fk-pill fk-pill-dark fk-pill-md">
          See every integration <ArrowRight size={17} strokeWidth={1.8} aria-hidden />
        </Link>
      </div>
    </section>
  );
}
