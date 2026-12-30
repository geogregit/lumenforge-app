const WAKE_TOKEN = "(?:allay|alley|ally|allie|olay|ellay|a(?:[\\s-]?lay))";
const WAKE_PHRASE = new RegExp(`(?:^|[^\\p{L}\\p{N}])((?:hey[\\s,]+)?${WAKE_TOKEN})(?=$|[^\\p{L}\\p{N}])`, "iu");
const DISMISS_PHRASE = /^(?:(?:hey[\s,]+)?(?:allay|alley|ally|allie|olay|ellay|a(?:[\s-]?lay))[\s,]*)?(?:close|dismiss|never\s*mind|nevermind)[.!?]*$/iu;

export type WakeMatch = {
  woke: boolean;
  phrase: string;
  rest: string;
};

function cleanSpeech(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

export function matchWakeWord(text: string): WakeMatch {
  const cleaned = cleanSpeech(text);
  if (!cleaned) return { woke: false, phrase: "", rest: "" };
  const match = WAKE_PHRASE.exec(cleaned);
  if (!match || match.index === undefined) return { woke: false, phrase: "", rest: cleaned };
  const phrase = match[1] ?? "";
  const start = match.index + match[0].indexOf(phrase);
  const rest = cleanSpeech(`${cleaned.slice(0, start)} ${cleaned.slice(start + phrase.length)}`).replace(/^[,.\-–:]+|[,.\-–:]+$/g, "").trim();
  return { woke: true, phrase, rest };
}

export function stripWakePhrase(text: string): string {
  return matchWakeWord(text).rest;
}

export function isDismissPhrase(text: string): boolean {
  return DISMISS_PHRASE.test(cleanSpeech(text));
}

export function isWakeOnly(text: string): boolean {
  const match = matchWakeWord(text);
  return match.woke && match.rest.length === 0;
}
