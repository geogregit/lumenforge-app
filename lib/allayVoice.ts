/** Shared Allay voice settings, copied from green-george/vivy cursor/topic-diagrams-0c2a at 354b620e22d41296e9ee74c315cd1d6e931c7838. */

export const SPEECH_MODEL = "gpt-4o-mini-tts";
export const SPEECH_VOICE = "coral";
export const SPEECH_FORMAT = "mp3";
export const SPEECH_MIME = "audio/mpeg";
export const SPEECH_SPEED = 1;

export const REALTIME_MODEL = "gpt-realtime-2.1-mini";
export const REALTIME_VOICE = "coral";
export const REALTIME_TRANSCRIPTION_MODEL = "gpt-realtime-whisper";
export const REALTIME_TURN_DETECTION = "semantic_vad";

export function speechInstructions(language = "English"): string {
  return `Speak in a warm, clear, engaging, conversational mentor voice at a natural everyday pace. Sound human and present, never robotic, monotone, or dragging. Speak only the written words, in ${language}. Do not add, remove, or rephrase any words. Do not add an introduction or a closing.`;
}

export function speechBody(text: string, language = "English") {
  return {
    model: SPEECH_MODEL,
    input: text,
    voice: SPEECH_VOICE,
    instructions: speechInstructions(language),
    response_format: SPEECH_FORMAT as "mp3",
    speed: SPEECH_SPEED,
  };
}
