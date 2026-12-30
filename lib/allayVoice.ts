/** Shared Allay voice settings. Speech now uses the Realtime replacement for the retired TTS models. */

export const SPEECH_MODEL = "gpt-realtime-2.1-mini";
export const SPEECH_VOICE = "coral";
export const SPEECH_FORMAT = "mp3";
export const SPEECH_MIME = "audio/mpeg";
export const SPEECH_SPEED = 1;
export const SPEECH_PCM_RATE = 24000;

export const REALTIME_MODEL = "gpt-realtime-2.1-mini";
export const REALTIME_VOICE = "coral";
export const REALTIME_TRANSCRIPTION_MODEL = "gpt-realtime-whisper";
export const REALTIME_TURN_DETECTION = "semantic_vad";

export function speechInstructions(language = "English"): string {
  return `Speak in a warm, clear, engaging, conversational mentor voice at a natural everyday pace. Sound human and present, never robotic, monotone, or dragging. Speak only the written words, in ${language}. Do not add, remove, or rephrase any words. Do not add an introduction or a closing.`;
}

export function speechReadInstructions(language = "English"): string {
  return `${speechInstructions(language)} Read the user's text exactly, word for word. Do not answer it, summarize it, or add any other words.`;
}

export function speechResponseCreate() {
  return {
    type: "response.create" as const,
    response: {
      output_modalities: ["audio"] as const,
      audio: {
        output: {
          format: { type: "audio/pcm" as const, rate: SPEECH_PCM_RATE },
          voice: SPEECH_VOICE,
        },
      },
    },
  };
}

export function speechSession(language = "English") {
  return {
    type: "realtime" as const,
    model: SPEECH_MODEL,
    output_modalities: ["audio"] as const,
    instructions: speechReadInstructions(language),
    audio: {
      output: {
        voice: SPEECH_VOICE,
        speed: SPEECH_SPEED,
        format: { type: "audio/pcm" as const, rate: SPEECH_PCM_RATE },
      },
    },
  };
}
