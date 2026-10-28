/**
 * Faces for the made-up people in Livoform's demos: the marketing scenes and
 * the app's sample data. Never for real accounts, which keep their own
 * picture or initials.
 *
 * The photos are in /public/people (192px WebP), each described by who it
 * shows, so a name gets a face that fits it. The same name always gets the
 * same face, on every page: a name in KNOWN has its face chosen by hand, and
 * any other name is matched by its first name (for gender) and surname (for
 * background), then picked from the matching faces by a hash of the name.
 */

type Gender = "f" | "m";
type Look = "black" | "east-asian" | "south-asian" | "southeast-asian" | "white" | "latin" | "middle-eastern" | "pacific";

/** Each photo: its number in /public/people, who it shows. */
const FACES: [number, Gender, Look][] = [
  [10, "f", "black"],
  [11, "m", "east-asian"],
  [12, "f", "white"],
  [13, "m", "south-asian"],
  [14, "f", "latin"],
  [15, "m", "middle-eastern"],
  [16, "f", "black"],
  [17, "m", "white"],
  [18, "f", "southeast-asian"],
  [19, "f", "latin"],
  [20, "f", "south-asian"],
  [21, "m", "black"],
  [22, "f", "east-asian"],
  [23, "m", "white"],
  [24, "f", "middle-eastern"],
  [25, "m", "latin"],
  [26, "f", "middle-eastern"],
  [27, "m", "south-asian"],
  [28, "f", "black"],
  [29, "m", "east-asian"],
  [30, "f", "white"],
  [31, "f", "latin"],
  [32, "m", "pacific"],
  [33, "f", "middle-eastern"],
  [34, "m", "black"],
  [35, "f", "east-asian"],
  [36, "m", "white"],
  [37, "f", "south-asian"],
  [38, "f", "latin"],
  [39, "m", "middle-eastern"],
  [40, "f", "black"],
  [41, "f", "white"],
  [42, "m", "southeast-asian"],
  [43, "f", "east-asian"],
  [44, "m", "south-asian"],
  [45, "f", "latin"],
  [46, "m", "black"],
  [47, "f", "white"],
  [48, "f", "east-asian"],
  [49, "m", "latin"],
  [50, "f", "south-asian"],
  [51, "m", "white"],
  [52, "f", "black"],
  [53, "m", "latin"],
  [54, "f", "southeast-asian"],
  [55, "f", "white"],
  [56, "m", "black"],
  [57, "f", "middle-eastern"],
  [58, "f", "pacific"],
  [59, "m", "south-asian"],
  [60, "m", "black"],
  [61, "f", "south-asian"],
  [62, "m", "white"],
  [63, "f", "middle-eastern"],
  [64, "m", "white"],
  [65, "m", "black"],
  [66, "f", "south-asian"],
  [67, "m", "south-asian"],
  [68, "m", "white"],
];

/** The people already in the demos, each given a face by hand. */
const KNOWN: Record<string, number> = {
  "Priya Shah": 20,
  "Priya Nair": 61,
  "Ravi Menon": 13,
  "Maya Ortiz": 45,
  "Ana Ruiz": 31,
  "Ana Lima": 38,
  "Ines Duarte": 19,
  "Tom Reyes": 25,
  "Ben Carter": 62,
  "John Smith": 64,
  "Tom Becker": 68,
  "Dan Whitfield": 23,
  "Jonas Sand": 17,
  "Leo Brandt": 36,
  "Leo Marchetti": 53,
  "Aoife Byrne": 12,
  "Sara Nilsson": 30,
  "Lena Fischer": 47,
  "Tom Okafor": 60,
  "Aisha Okafor": 16,
  "Maya Okafor": 10,
  "Sam Osei": 56,
  "Marcus Hall": 46,
  "Marcus Lee": 29,
  "Leo Kim": 11,
  "Sam Lee": 43,
  "Hana Kim": 22,
  "Alex Kim": 35,
};

/** First names read as women's; any other is given a man's face. */
const FEMALE = new Set(
  "aisha alex alice amara amelia ana anna aoife ava beatriz camila chloe chiamaka claire daniela elena ella emily emma eva fatima grace hana hannah ines isabel jade julia keiko lena lucia maria maya mei mia nadia naomi nina noor olivia priya rosa sara sarah sofia sophie yuki zara zoe ngozi amina layla leila mariam yasmin ananya divya kavya meera neha pooja sunita aiko mina jiwoo seo-yeon lin xin wen fiona sinead".split(
    " ",
  ),
);

const SURNAME: Record<Look, string[]> = {
  black: ["okafor", "osei", "adeyemi", "mensah", "okoro", "diallo", "nwosu", "asante", "boateng", "kamara", "hall", "jackson", "washington"],
  "east-asian": ["kim", "lee", "park", "choi", "chen", "wang", "li", "zhang", "liu", "tanaka", "sato", "suzuki", "yamamoto", "nakamura", "wong", "ito"],
  "south-asian": ["shah", "nair", "menon", "patel", "singh", "kumar", "gupta", "sharma", "iyer", "reddy", "rao", "khan", "das", "bose", "joshi", "mehta"],
  "southeast-asian": ["nguyen", "tran", "santos", "reyes-cruz", "lim", "tan", "wijaya", "bautista", "pham"],
  white: ["smith", "brown", "carter", "becker", "brandt", "fischer", "nilsson", "byrne", "murphy", "walsh", "whitfield", "sand", "muller", "schmidt", "jones", "taylor", "wilson", "marchetti", "rossi", "dubois", "martin"],
  latin: ["ortiz", "ruiz", "reyes", "lima", "duarte", "garcia", "lopez", "martinez", "rodriguez", "hernandez", "gomez", "silva", "costa", "torres", "ramirez", "flores"],
  "middle-eastern": ["haddad", "khalil", "nasser", "aziz", "hassan", "said", "farah", "karimi", "rahimi", "yilmaz", "demir"],
  pacific: ["tui", "fifita", "taufa", "leota", "aumua"],
};

function hash(s: string) {
  let h = 2166136261;
  for (const ch of s) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

function lookOf(surname: string): Look | null {
  for (const [look, names] of Object.entries(SURNAME) as [Look, string[]][]) if (names.includes(surname)) return look;
  return null;
}

/** The photo number for a made-up person's name: the same every time. */
export function faceNumber(name: string): number {
  const clean = name.trim();
  if (KNOWN[clean]) return KNOWN[clean]!;
  const parts = clean.toLowerCase().split(/\s+/);
  const first = parts[0] ?? "";
  const last = parts.length > 1 ? parts[parts.length - 1]! : "";
  const gender: Gender = FEMALE.has(first) ? "f" : "m";
  const look = lookOf(last);
  const pool = FACES.filter(([, g, l]) => g === gender && (!look || l === look));
  const from = pool.length ? pool : FACES.filter(([, g]) => g === gender);
  return from[hash(clean.toLowerCase()) % from.length]![0];
}

/** Where the photo for a made-up person's name is served from. */
export function facePhoto(name: string) {
  return `/people/${faceNumber(name)}.webp`;
}
