let stream: MediaStream | null = null;
let pending: Promise<MediaStream> | null = null;

function live(current: MediaStream | null): current is MediaStream {
  return Boolean(current?.getAudioTracks().some((track) => track.readyState === "live"));
}

/** Start the microphone request immediately. Call this from a click or key gesture the first time. */
export function ensureAllayMic(): Promise<MediaStream> {
  if (live(stream)) return Promise.resolve(stream);
  if (pending) return pending;
  if (!navigator.mediaDevices?.getUserMedia) return Promise.reject(new Error("mic_unavailable"));
  pending = navigator.mediaDevices
    .getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
    .then((next) => {
      stream = next;
      pending = null;
      return next;
    })
    .catch((error) => {
      pending = null;
      const name = error instanceof DOMException ? error.name : "";
      console.warn("[Allay mic] getUserMedia failed", name || error);
      throw new Error(name === "NotAllowedError" || name === "SecurityError" ? "mic" : "mic");
    });
  return pending;
}

export function currentAllayMic(): MediaStream | null {
  return live(stream) ? stream : null;
}

export function releaseAllayMic() {
  if (!stream) return;
  for (const track of stream.getTracks()) track.stop();
  stream = null;
}
