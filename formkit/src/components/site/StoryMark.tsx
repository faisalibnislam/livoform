import { Glyph } from "@/components/brand/Glyph";
import { BrandLogo, StripeWordmark, type Brand } from "@/components/brand/BrandLogo";

/**
 * The mark beside a feature or integration's name: the company's own logo
 * for pages about one (or a few) of them, a quarter bigger than a glyph so
 * it reads as a logo; otherwise the page's glyph.
 */
const BRANDS: Record<string, Brand[] | "stripe"> = {
  notion: ["notion"],
  airtable: ["airtable"],
  hubspot: ["hubspot"],
  "google-sheets": ["sheets"],
  slack: ["slack"],
  discord: ["discord"],
  "microsoft-teams": ["teams"],
  webhooks: ["webhook"],
  stripe: "stripe",
  "chatgpt-claude": ["claude", "chatgpt"],
  "notion-airtable-hubspot": ["notion", "airtable", "hubspot"],
  "slack-discord-teams": ["slack", "discord", "teams"],
};

export function StoryMark({ slug, icon, size }: { slug: string; icon: string; size: number }) {
  const brands = BRANDS[slug];
  if (!brands) return <Glyph name={icon} size={size} />;
  const big = Math.round(size * 1.25);
  if (brands === "stripe") return <StripeWordmark height={big} />;
  return (
    <span style={{ display: "inline-flex", gap: 3, alignItems: "center" }}>
      {brands.map((b) => (
        <BrandLogo key={b} brand={b} size={big} />
      ))}
    </span>
  );
}
