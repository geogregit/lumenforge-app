import { SPEECH_FORMAT, SPEECH_MODEL, SPEECH_SPEED, speechInstructions } from "../../lib/allayVoice";
import { allaySpeechGeneration } from "../../lib/client/voiceMode";
import { allayGreeting } from "./speechPlan";

const memory = new Map<string, string>();
const inflight = new Map<string, Promise<string | null>>();
const failures = new Map<string, { count: number; at: number }>();
const FAILURE_WINDOW_MS = 8000;

function spokenKey(voice: string, language: string, greeting: string) {
  return greetingCacheKey(voice, language, greeting.trim() || allayGreeting());
}

function recentFailureCount(key: string) {
  const entry = failures.get(key);
  if (!entry) return 0;
  if (Date.now() - entry.at > FAILURE_WINDOW_MS) {
    failures.delete(key);
    return 0;
  }
  return entry.count;
}

function noteGreetingFailure(key: string) {
  failures.set(key, { count: recentFailureCount(key) + 1, at: Date.now() });
}

export function recentGreetingFailures(voice: string, language: string, greeting: string) {
  return recentFailureCount(spokenKey(voice, language, greeting));
}

export function greetingCacheKey(voice: string, language: string, greeting: string) {
  return `${SPEECH_MODEL}\n${voice}\n${language}\n${SPEECH_FORMAT}\n${SPEECH_SPEED}\n${speechInstructions(language)}\n${greeting}`;
}

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  return new Promise((resolve) => {
    const request = indexedDB.open("allay-speech", 2);
    request.onupgradeneeded = (event) => {
      const db = request.result;
      if (event.oldVersion < 2 && db.objectStoreNames.contains("clips")) db.deleteObjectStore("clips");
      if (!db.objectStoreNames.contains("clips")) db.createObjectStore("clips");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      console.warn("[Allay speech] greeting cache could not open", request.error);
      resolve(null);
    };
  });
}

async function readStored(key: string): Promise<Blob | null> {
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    const tx = db.transaction("clips", "readonly");
    const request = tx.objectStore("clips").get(key);
    request.onsuccess = () => resolve(request.result instanceof Blob ? request.result : null);
    request.onerror = () => resolve(null);
  });
}

async function writeStored(key: string, blob: Blob) {
  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    const tx = db.transaction("clips", "readwrite");
    tx.objectStore("clips").put(blob, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

export async function loadGreetingClip(
  voice: string,
  language: string,
  greeting: string,
  synthesize?: (text: string) => Promise<string | null>,
): Promise<string | null> {
  const spoken = greeting.trim() || allayGreeting();
  const key = greetingCacheKey(voice, language, spoken);
  const cached = memory.get(key);
  if (cached) return cached;
  const pending = inflight.get(key);
  if (pending) return pending;
  let settle: (url: string | null) => void = () => undefined;
  const task = new Promise<string | null>((resolve) => {
    settle = resolve;
  });
  inflight.set(key, task);
  void loadGreetingClipNow(key, spoken, synthesize).then(settle, () => settle(null));
  try {
    return await task;
  } finally {
    if (inflight.get(key) === task) inflight.delete(key);
  }
}

async function loadGreetingClipNow(
  key: string,
  greeting: string,
  synthesize?: (text: string) => Promise<string | null>,
): Promise<string | null> {
  const cached = memory.get(key);
  if (cached) return cached;
  const stored = await readStored(key);
  if (stored && stored.size > 16) {
    const url = URL.createObjectURL(stored);
    memory.set(key, url);
    return url;
  }
  if (!synthesize) return null;
  const generation = allaySpeechGeneration();
  let url: string | null = null;
  try {
    url = await synthesize(greeting);
  } catch (error) {
    console.warn("[Allay speech] greeting TTS failed", error);
  }
  if (generation !== allaySpeechGeneration()) return null;
  if (!url) {
    noteGreetingFailure(key);
    console.warn("[Allay speech] greeting TTS did not return audio");
    return null;
  }
  failures.delete(key);
  try {
    const blob = await fetch(url).then((response) => response.blob());
    if (blob.size > 16) await writeStored(key, blob);
  } catch (error) {
    console.warn("[Allay speech] greeting cache write failed", error);
  }
  memory.set(key, url);
  return url;
}
