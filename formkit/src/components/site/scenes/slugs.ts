/**
 * Pages without a scene of their own borrow the one closest to their work:
 * use cases, integrations, guides and the smaller feature pages.
 */
export const CASE_SCENES: Record<string, string> = {
  agencies: "branding",
  education: "quizzes",
  sales: "ai-replies",
  events: "payments",
  hr: "logic",
  nonprofits: "payments",
  "customer-support": "ai-replies",
  "product-research": "insights",
  marketing: "google-sheets",
  coaches: "branding",
  "real-estate": "builder",
  restaurants: "notifications",
  wellness: "logic",
  // Integrations
  notion: "integrations",
  airtable: "integrations",
  hubspot: "integrations",
  "google-sheets": "integrations",
  slack: "integrations",
  discord: "integrations",
  "microsoft-teams": "integrations",
  webhooks: "integrations",
  stripe: "payments",
  "chatgpt-claude": "ai-assistants",
  // Feature pages
  calculations: "payments",
  "multi-language": "branding",
  "partial-responses": "insights",
  "file-uploads": "builder",
  "formkit-ai": "ai-form-builder",
  "notion-airtable-hubspot": "integrations",
  "slack-discord-teams": "integrations",
  inbox: "insights",
  analytics: "insights",
  teams: "versions",
  "import-forms": "ai-form-builder",
  "share-and-embed": "branding",
  // Guides
  "accept-payments-online-form": "payments",
  "conditional-logic-forms": "logic",
  "google-sheets-form": "integrations",
};

/** The scene slug a page shows. */
export function sceneSlug(slug: string, has: (s: string) => boolean) {
  // A page may borrow from a page that borrows in turn: follow it to a real scene.
  let at = slug;
  for (let i = 0; i < 4 && !has(at); i++) at = CASE_SCENES[at] ?? "";
  return has(at) ? at : "";
}
