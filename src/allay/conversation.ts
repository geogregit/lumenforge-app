export const REALTIME_MODEL = "gpt-realtime-2.1-mini";
export const REALTIME_IDLE_MS = 30_000;
export const REALTIME_VOICES = ["alloy", "ash", "ballad", "coral", "echo", "sage", "shimmer", "verse", "marin", "cedar"] as const;

export type RealtimeVoice = (typeof REALTIME_VOICES)[number];

const END_PHRASE = /^(?:(?:hey[\s,]+)?(?:allay|alley|ally|allie|olay|ellay|a(?:[\s-]?lay))[\s,]*)?(?:goodbye|good\s*bye|bye|that'?s\s+all|that\s+is\s+all|close|dismiss|never\s*mind|nevermind)[.!?]*$/iu;

export function realtimeVoice(voice: string | undefined): RealtimeVoice {
  return REALTIME_VOICES.includes(voice as RealtimeVoice) ? (voice as RealtimeVoice) : "coral";
}

export function isConversationEndPhrase(text: string): boolean {
  return END_PHRASE.test(text.replace(/\s+/g, " ").trim());
}

export function idleExpired(lastActivityAt: number, now: number, idleMs = REALTIME_IDLE_MS): boolean {
  return now - lastActivityAt >= idleMs;
}

export function idleShouldEnd(
  lastActivityAt: number,
  now: number,
  speaking: boolean,
  idleMs = REALTIME_IDLE_MS,
): boolean {
  if (speaking) return false;
  return idleExpired(lastActivityAt, now, idleMs);
}

export function realtimeInstructions(input: {
  view: string;
  title: string;
  language: string;
  region: string;
}): string {
  const screen = input.title ? `${input.view}: ${input.title}` : input.view;
  return [
    "You are Allay, George's warm, concise female AI assistant inside the ALLAYABODE business dashboard.",
    "Speak naturally and conversationally in short spoken replies.",
    `The current screen is ${screen}. Help with that screen.`,
    "This dashboard holds scheduling, clients, spreadsheet import, routes, notifications, settings, visit notes, and email or text sending.",
    "Answer questions about the pages and what the app does. Give read-only help. Do not claim you changed, saved, sent, booked, or deleted anything.",
    `Speak in ${input.language}. The chosen region is ${input.region}.`,
    "Keep the conversation going across turns.",
    "Do not ask for or repeat personal details, emails, phone numbers, or links.",
    "If the user says goodbye, that's all, or close, say a brief goodbye.",
  ].join(" ");
}
