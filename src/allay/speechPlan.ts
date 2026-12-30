export const ALLAY_GENERIC_GREETING = "Hi, I'm Allay. How can I help?";
export const SPEECH_FALLBACK_MS = 1200;

export function allayFirstName(name?: string | null): string {
  const first = (name ?? "").trim().split(/\s+/)[0] ?? "";
  if (!/^[\p{L}][\p{L}'’-]{0,39}$/u.test(first)) return "";
  return first;
}

export function allayGreeting(name?: string | null): string {
  const first = allayFirstName(name);
  return first ? `Yes, ${first}?` : ALLAY_GENERIC_GREETING;
}

const LANGUAGE_TAGS: Record<string, string> = {
  English: "en",
  Spanish: "es",
  French: "fr",
  German: "de",
  Portuguese: "pt",
  Italian: "it",
  Dutch: "nl",
  Japanese: "ja",
  Korean: "ko",
  Chinese: "zh",
  Hindi: "hi",
  Arabic: "ar",
};

const REGION_TAGS: Record<string, string> = {
  "United States": "US",
  "United Kingdom": "GB",
  Canada: "CA",
  "European Union": "EU",
  Australia: "AU",
  India: "IN",
  Mexico: "MX",
  Brazil: "BR",
  Japan: "JP",
};

export function speechLocale(language = "English", region = "United States"): string {
  const lang = LANGUAGE_TAGS[language] ?? "en";
  const area = REGION_TAGS[region];
  if (lang === "en" && area === "GB") return "en-GB";
  if (lang === "en" && area === "AU") return "en-AU";
  if (lang === "en" && area === "IN") return "en-IN";
  if (lang === "en" && area === "CA") return "en-CA";
  if (lang === "es" && area === "MX") return "es-MX";
  if (lang === "pt" && area === "BR") return "pt-BR";
  if (lang === "fr" && area === "CA") return "fr-CA";
  return area && area !== "EU" ? `${lang}-${area}` : lang;
}

export function splitSpeechChunks(text: string): string[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return [];
  const parts = clean.match(/[^.!?]+[.!?]+|[^.!?]+$/g) ?? [clean];
  const chunks: string[] = [];
  for (const part of parts) {
    const piece = part.trim();
    if (!piece) continue;
    const prev = chunks[chunks.length - 1];
    if (prev && (prev.length < 8 || piece.length < 8)) chunks[chunks.length - 1] = `${prev} ${piece}`;
    else chunks.push(piece);
  }
  return chunks.length ? chunks : [clean];
}

export function shouldUseBrowserVoice(input: { elapsedMs: number; playing: boolean; ttsFailed: boolean; blocked: boolean }): boolean {
  if (input.playing) return false;
  return input.ttsFailed || input.blocked || input.elapsedMs >= SPEECH_FALLBACK_MS;
}

export type SpeechVoiceLike = {
  name: string;
  lang: string;
  gender?: string;
  voiceURI?: string;
};

export type SpeechVoiceChoice<T extends SpeechVoiceLike> = {
  voice: T | null;
  pitch: number;
  female: boolean;
};

const FEMALE_NAMES = [
  "ava", "samantha", "allison", "susan", "karen", "moira", "tessa", "fiona", "serena", "kate", "kathy",
  "victoria", "nicky", "martha", "veena", "zoe", "siri female", "google us english", "google uk english female",
  "microsoft zira", "microsoft hazel", "microsoft susan", "microsoft heera", "microsoft hortense", "microsoft helena",
  "microsoft haruka", "microsoft huihui", "microsoft yaoyao", "microsoft aria", "microsoft jenny", "microsoft michelle",
  "microsoft ana", "microsoft emma", "zira", "hazel", "heera", "aria", "jenny", "slt",
];

const MALE_NAMES = [
  "alex", "daniel", "fred", "tom", "aaron", "arthur", "rishi", "gordon", "oliver", "ralph", "albert", "bruce",
  "junior", "david", "mark", "george", "james", "richard", "ravi", "sean", "paul", "thomas", "kal", "rms", "awb",
  "google uk english male",
];

function voiceText(voice: SpeechVoiceLike): string {
  return `${voice.name} ${voice.voiceURI ?? ""}`.toLowerCase();
}

function hasName(text: string, name: string): boolean {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|[^a-z])${escaped}(?:$|[^a-z])`).test(text);
}

export function isMaleVoice(voice: SpeechVoiceLike): boolean {
  const gender = voice.gender?.trim().toLowerCase();
  if (gender === "male" || gender === "m") return true;
  if (gender === "female" || gender === "f") return false;
  const text = voiceText(voice);
  if (/\bfemale\b|\bwoman\b/.test(text)) return false;
  if (/\bmale\b/.test(text)) return true;
  return MALE_NAMES.some((name) => hasName(text, name));
}

export function isFemaleVoice(voice: SpeechVoiceLike): boolean {
  const gender = voice.gender?.trim().toLowerCase();
  if (gender === "female" || gender === "f") return true;
  if (gender === "male" || gender === "m") return false;
  if (isMaleVoice(voice)) return false;
  const text = voiceText(voice);
  if (/\bfemale\b|\bwoman\b/.test(text)) return true;
  return FEMALE_NAMES.some((name) => hasName(text, name) || text.includes(name));
}

function voiceScore(voice: SpeechVoiceLike, locale: string): number {
  const text = voiceText(voice);
  const voiceLang = voice.lang.toLowerCase();
  const wanted = locale.toLowerCase();
  let score = 0;
  if (voiceLang === wanted) score += 40;
  else if (voiceLang.startsWith(wanted.slice(0, 2))) score += 20;
  if (/premium|enhanced|neural|natural/.test(text)) score += 50;
  if (/compact|eloquence/.test(text)) score -= 20;
  const preferred = FEMALE_NAMES.findIndex((name) => hasName(text, name) || text.includes(name));
  if (preferred >= 0) score += 80 - preferred;
  return score;
}

function bestVoice<T extends SpeechVoiceLike>(voices: T[], locale: string): T | null {
  if (!voices.length) return null;
  return [...voices].sort((left, right) => voiceScore(right, locale) - voiceScore(left, locale))[0] ?? null;
}

export function chooseSpeechVoice<T extends SpeechVoiceLike>(voices: T[], locale: string): SpeechVoiceChoice<T> {
  const female = voices.filter((voice) => isFemaleVoice(voice));
  const chosenFemale = bestVoice(female, locale);
  if (chosenFemale) return { voice: chosenFemale, pitch: 1, female: true };
  const safe = voices.filter((voice) => !isMaleVoice(voice));
  return { voice: bestVoice(safe, locale), pitch: 1.18, female: false };
}

export function pickSpeechVoice<T extends SpeechVoiceLike>(voices: T[], locale: string): T | null {
  return chooseSpeechVoice(voices, locale).voice;
}
