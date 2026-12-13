// The names people type. Shown to everyone, so they are short, plain and checked.

export const MAX_NAME = 16;
export const NOBODY = "Player";

// Found anywhere in a name, also with the letters spaced out or swapped for digits.
const ANYWHERE = ["fuck", "fuk", "shit", "cunt", "nigg", "nigr", "faggot", "bitch", "whore", "slut", "retard", "hitler",
  "nazi", "penis", "vagina", "pussy", "dildo", "porn", "jizz", "asshole", "bastard", "tranny", "chink", "molest",
  "pedo", "paedo", "blowjob", "handjob", "killyourself", "dickhead", "masturb", "ejacul", "genocid", "wanker", "tits"];
// Only as a word of its own: these are inside harmless words and names.
const ALONE = ["ass", "arse", "cum", "cock", "dick", "dyke", "fag", "fags", "kkk", "kys", "rape", "rapist", "sex", "spic",
  "tit", "coon", "kike", "paki", "homo", "boob", "boobs", "anal", "anus", "hoe", "twat", "prick", "1488", "88hh", "heil", "wank"];

const SWAPS = { 0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t", 8: "b", 9: "g", "@": "a", $: "s", "!": "i" };

function plain(text) {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

/** The name to show, or null when it may not be used. Empty becomes "Player". */
export function cleanName(raw) {
  const name = String(raw ?? "").normalize("NFC").replace(/\s+/g, " ").trim();
  if (name === "") return NOBODY;
  if ([...name].length > MAX_NAME) return null;
  // Latin letters, digits and a little punctuation: the fonts in the games have no others.
  if (!/^[A-Za-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u00FF0-9 ._'-]+$/.test(name)) return null;
  if (!/[A-Za-z\u00C0-\u00FF0-9]/.test(name)) return null;
  const low = plain(name);
  const read = low.replace(/[0-9]/g, (c) => SWAPS[c] ?? c);
  for (const form of [low, read, read.replace(/1|l/g, "i")]) {
    const letters = form.replace(/[^a-z0-9]/g, "");
    const single = letters.replace(/(.)\1+/g, "$1");
    if (ANYWHERE.some((w) => letters.includes(w) || single.includes(w))) return null;
    const words = form.split(/[^a-z0-9]+/);
    if (ALONE.some((w) => words.includes(w) || letters === w)) return null;
  }
  return name;
}
