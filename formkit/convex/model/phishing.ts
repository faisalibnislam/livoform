/**
 * Signs that a form is a phishing page: a question asking for a password, a
 * PIN or card details; a well-known company's name; account-scare wording.
 * Checked when a form is published (forms.publishNow, moderation queue).
 * Plenty of honest forms trip one sign (an event asking for a Wi-Fi
 * password); it is the combination that matters.
 */

const CREDENTIAL =
  /\b(password|passcode|pass code|pin(?: code| number)?|cvv|cvc|card security code|security code|card number|credit card number|debit card number|card expiry|expiry date|one[- ]time (?:code|password|passcode)|otp|verification code|2fa code|authenticator code|seed phrase|recovery phrase|secret phrase|private key|social security number|ssn|online banking|bank login|routing number|sort code|mother'?s maiden name)\b/i;

const BRANDS =
  /\b(paypal|apple ?id|icloud|microsoft|office ?365|outlook|hotmail|gmail|google account|netflix|amazon|facebook|instagram|whatsapp|meta business|linkedin|coinbase|binance|metamask|trust ?wallet|ledger|chase|wells fargo|bank of america|citibank|hsbc|barclays|lloyds|santander|dhl|fedex|ups|usps|royal mail|irs|hmrc|docusign|dropbox|wetransfer|adobe|zoom|steam|roblox)\b/i;

const URGENT =
  /(verify your (?:account|identity|email)|confirm your (?:account|identity|details|password)|account (?:has been |was |is |will be )?(?:suspended|locked|limited|disabled|closed|deactivated)|unusual (?:sign[- ]in|login|activity)|update your (?:billing|payment|bank) (?:details|information|info)|within 24 hours|avoid (?:suspension|closure)|re-?activate your account|your mailbox is full)/i;

type Block = { kind?: string; type?: string; title?: string; help?: string; options?: string[] };

export type Signals = { credential: string[]; brand: string[]; urgent: string[] };

export function phishingSignals(form: { title?: string; description?: string; welcome?: unknown; thanks?: unknown }, blocks: Block[]): Signals {
  const words = (x: unknown) => (typeof x === "string" ? x : x && typeof x === "object" ? Object.values(x as object).filter((v) => typeof v === "string").join(" ") : "");
  const page = [form.title, form.description, words(form.welcome), words(form.thanks), ...blocks.map((b) => [b.title, b.help, ...(b.options ?? [])].join(" "))].join("\n");
  const asks = blocks.filter((b) => b.kind === "field" && b.type !== "hidden").map((b) => `${b.title ?? ""} ${b.help ?? ""}`);
  const found = (re: RegExp, texts: string[]) => [...new Set(texts.flatMap((t) => [...t.matchAll(new RegExp(re.source, "gi"))].map((m) => m[0].toLowerCase())))];
  return { credential: found(CREDENTIAL, asks), brand: found(BRANDS, [page]), urgent: found(URGENT, [page]) };
}

/** Worth a look from staff: a question asking for credentials, or a brand with account-scare wording. */
export function worthFlagging(s: Signals) {
  return s.credential.length > 0 || (s.brand.length > 0 && s.urgent.length > 0);
}

/** Held until staff look: asking for credentials while using a brand's name or scare wording. */
export function worthHolding(s: Signals) {
  return s.credential.length > 0 && (s.brand.length > 0 || s.urgent.length > 0);
}

export function describeSignals(s: Signals) {
  return [
    s.credential.length ? `asks for ${s.credential.slice(0, 4).join(", ")}` : "",
    s.brand.length ? `names ${s.brand.slice(0, 4).join(", ")}` : "",
    s.urgent.length ? `says "${s.urgent[0]}"` : "",
  ]
    .filter(Boolean)
    .join("; ");
}

/**
 * Text with its web addresses taken out, with or without https://, keeping
 * email addresses. For confirmation emails from free accounts, which go out
 * from Livoform's own address to whatever address a respondent typed: without
 * links they can't carry someone to a fake sign-in page under Livoform's name.
 */
export function stripLinks(text: string) {
  return text
    .replace(/https?:\/\/[^\s)"'<>]+/gi, "")
    .replace(/(?<![@\w.-])(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}(?:\/[^\s)"'<>]*)?/gi, "")
    .replace(/[ \t]{2,}/g, " ");
}
