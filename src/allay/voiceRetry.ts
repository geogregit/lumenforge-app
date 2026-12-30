export const SPEECH_ATTEMPTS = 3;

export function speechRetryDelay(attempt: number) {
  return 320 * (attempt + 1);
}

export async function requestSpeechWithRetry(
  load: () => Promise<string | null>,
  attempts = SPEECH_ATTEMPTS,
): Promise<string | null> {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    if (attempt > 0) {
      await new Promise((resolve) => setTimeout(resolve, speechRetryDelay(attempt - 1)));
    }
    const url = await load().catch(() => null);
    if (url) return url;
  }
  return null;
}
