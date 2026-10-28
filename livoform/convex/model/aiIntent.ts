/**
 * What a message to Livoform AI is asking for.
 *
 * Shared by the server, which acts on it, and the app, which shows the steps it
 * is working through while it waits. Only "create" spends a credit, so the
 * routing leans away from it: talk is answered as talk, and a request about a
 * form that is already open never quietly becomes a new one.
 */

export type Intent = "create" | "revise" | "append" | "logic" | "theme" | "tone" | "insight" | "across" | "chat" | "screen";

export const INTENTS: Intent[] = ["create", "revise", "append", "logic", "theme", "tone", "insight", "across", "chat"];

const KIND =
  /\b(form|survey|questionnaire|intake|sign.?up|registration|application|feedback|contact|booking|order|waitlist|poll|rsvp|quiz|check.?in|enquiry|inquiry)\b/;
const ASKS = /^\s*(please\s+)?(build|make|create|draft|write|design|set up|i need|i want|i'd like|give me|a|an|new)\b/i;

export function aiIntent(raw: string, context: { hasForm: boolean; hasDraft: boolean }): Intent {
  const t = raw.trim();
  const p = ` ${t.toLowerCase()} `;
  const has = (re: RegExp) => re.test(p);
  const words = t.split(/\s+/).filter(Boolean).length;

  // Several forms at once: "across my event forms", "all my forms", "every form".
  if (
    has(/\b(across|all|every|each of)\b[^.?!]{0,24}\bforms\b|\bevery form\b|\bmy forms\b/) &&
    has(/summar|\bsay|said|complain|people|respon|trend|common|compar|\bmost\b|feedback|\bwhat\b|\bhow\b|\bwhy\b|\?/) &&
    !(KIND.test(p) && ASKS.test(t))
  ) {
    return "across";
  }

  if (has(/summar|what are people|responses say|insight|read the responses|drop.?off|how many responses|what do (the )?responses/)) {
    return "insight";
  }

  // "How do I…", "where is…": a question about Livoform, answered with the way there,
  // never a change made. "How do I add logic?" is asking how, not for rules.
  if (HOW.test(t)) return "chat";

  const wantsNew = has(/\b(new|another|different|second|separate) (form|survey|questionnaire)\b/);
  const createAsk = KIND.test(p) && ASKS.test(t) && !has(/\b(this|that|these|the|my) (form|one|survey)\b/);

  // A draft on the table is changed, not replaced - unless a new one is asked for.
  if (context.hasDraft && !wantsNew && !isTalk(t, p, words)) {
    if (!createAsk || has(/\b(it|this|that|instead)\b/)) return "revise";
  }

  if (createAsk || wantsNew) return "create";
  if (has(/\btone\b|reword|rewrite|re-?phrase|friendl|warmer|more formal|less formal|casual|shorter|concise|tighten|plain english|polish|clearer/)) return "tone";
  if (has(/\blogic\b|\brules?\b|conditional|branch|skip logic|only show|only ask|hide |skip (to|ahead)/)) return "logic";
  if (has(/\btheme\b|palette|dark mode|colou?r scheme|brand it|style it|re.?brand|match our brand|look (warmer|darker|lighter)|make it (dark|light|blue|green|pink|warm)/)) return "theme";
  if (has(/add (a |an |another |some |two |three )?(question|field)s?|also ask|ask (them |people )?(about|for|how|what|if|whether)|include a|collect (their|an?|the)/)) return "append";
  if (isTalk(t, p, words)) return "chat";
  if (KIND.test(p) && !context.hasForm) return "create";
  return context.hasForm ? "chat" : words >= 5 ? "create" : "chat";
}

/** Asking how to do something, or where it is. */
const HOW =
  /^\s*(please\s+)?(how (do|does|can|could|would|should|to)\b|where (do|can|is|are|would|should)\b|where's\b|is (it|there) (possible|a way)\b|what happens (if|when)\b|why can'?t (i|we)\b|i can'?t find\b|show me how\b)/i;

function isTalk(t: string, p: string, words: number) {
  if (/^\s*(hi|hey|hello|yo|hiya|morning|afternoon|evening|good (morning|afternoon|evening))\b/.test(p)) return true;
  if (/\b(thanks|thank you|cheers|ta|nice one|great|perfect|cool|ok|okay|got it|never mind|nevermind|bye)\b/.test(p) && words <= 4) return true;
  if (/what can you do|who are you|what are you|how do(es)? (this|it|you) work|what is this|help me|can you help|how many credits|credits left|what do you cost|how much/.test(p)) return true;
  if (/\?\s*$/.test(t) && !ASKS.test(t)) return true;
  return words <= 3 && !ASKS.test(t);
}

/** What the app shows, one line at a time, while the request is out. */
export function aiPlan(intent: Intent, source?: string) {
  const read = source ? `Reading ${source}` : "Reading what you asked for";
  switch (intent) {
    case "create":
      return [read, "Choosing the questions", "Setting types and required fields", "Writing the welcome and thank-you"];
    case "revise":
      return ["Reading the draft", "Making the change", "Checking the questions still read well"];
    case "append":
      return [read, "Finding where these belong", "Writing the new questions"];
    case "logic":
      return ["Looking at your choice questions", "Working out what to branch on", "Writing the rules"];
    case "theme":
      return ["Reading the brief for a mood", "Matching it to a theme", "Checking contrast"];
    case "tone":
      return ["Reading every question", "Rewriting in the tone you asked for", "Keeping the meaning intact"];
    case "insight":
      return ["Collecting your responses", "Looking for patterns", "Writing it up"];
    case "across":
      return ["Collecting your forms", "Reading each one's responses", "Comparing them", "Writing it up"];
    case "screen":
      return ["Reading the page", "Working it out"];
    default:
      return [];
  }
}

const COMMON_EN =
  /\b(the|a|an|and|or|to|of|for|in|on|with|my|me|i|you|it|this|that|is|are|can|could|please|make|add|build|create|form|question|what|how|why|who|which|more|less)\b/;

/**
 * Whether a message reads as English, so the keyword routing above can be
 * trusted with it. Anything else is routed by the model instead.
 */
export function looksEnglish(raw: string) {
  const t = raw.trim().toLowerCase();
  const letters = t.match(/\p{L}/gu) ?? [];
  if (!letters.length) return true;
  const latin = letters.filter((c) => c >= "a" && c <= "z").length;
  if (latin / letters.length < 0.8) return false;
  const words = t.split(/\s+/).filter(Boolean);
  return words.length < 3 || COMMON_EN.test(` ${t} `);
}

/** Asking for something to be done on the page: filter, mark, tag, export, change. */
const ACT =
  /\b(mark|filter|show (me )?(only|just)|only show|search|find|export|download|tag|untag|status|set |turn (on|off)|switch (on|off)|enable|disable|change|close|reopen|take me|go to|open)\b/;

/**
 * What a message is for once the page is known: anything the page itself can
 * answer or do is "screen"; building and editing forms keep their own jobs.
 */
export function screenIntent(raw: string, intent: Intent, context: { hasForm: boolean; acts: boolean }): Intent {
  const p = ` ${raw.trim().toLowerCase()} `;
  if (context.acts && ACT.test(p) && intent !== "create" && intent !== "append" && intent !== "theme") return "screen";
  if (intent === "chat") return "screen";
  // Reading responses needs a form; away from one, the page is what there is to read.
  if (intent === "insight" && !context.hasForm) return "screen";
  return intent;
}
