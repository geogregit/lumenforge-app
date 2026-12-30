export const ALLAY_LISTEN_KEY = "allay.listen.v1";
export const ALLAY_MIC_KEY = "allay.mic.v1";
export const ALLAY_VOICE_KEY = "allay.voiceplay.v1";

const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

export function subscribeAllayPrefs(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function readFlag(key: string, fallback: boolean): boolean {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return raw === "1";
  } catch {
    return fallback;
  }
}

function writeFlag(key: string, value: boolean) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, value ? "1" : "0");
  emit();
}

/** Default intent is on. The browser still needs a user gesture before the mic can start. */
export function loadListenPref(): boolean {
  return readFlag(ALLAY_LISTEN_KEY, true);
}

export function saveListenPref(on: boolean) {
  writeFlag(ALLAY_LISTEN_KEY, on);
}

export function loadMicGranted(): boolean {
  return readFlag(ALLAY_MIC_KEY, false);
}

export function saveMicGranted(on: boolean) {
  writeFlag(ALLAY_MIC_KEY, on);
}

export function loadVoicePref(): boolean {
  return readFlag(ALLAY_VOICE_KEY, true);
}

export function saveVoicePref(on: boolean) {
  writeFlag(ALLAY_VOICE_KEY, on);
}
