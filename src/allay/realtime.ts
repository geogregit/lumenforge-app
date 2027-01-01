import { bandsFromAnalyser, type AllaySpeechBands } from "./voice";
import { currentAllayMic, ensureAllayMic } from "./micStream";
import { getAllayAudioElement, resumeAllayAudio } from "./audioSession";

export type RealtimeHandlers = {
  onUserSpeechStart?: () => void;
  onUserSpeechStop?: () => void;
  onUserCaption?: (text: string, final: boolean) => void;
  onAssistantCaption?: (text: string, final: boolean) => void;
  onAssistantSpeakStart?: () => void;
  onAssistantSpeakStop?: () => void;
  onLevel?: (bands: AllaySpeechBands) => void;
  onError?: (reason: string) => void;
};

export type RealtimeSession = {
  sendText: (text: string) => void;
  interrupt: () => void;
  setMuted: (muted: boolean) => void;
  close: () => void;
};

export type SessionGrant = {
  value?: string;
  mode?: string;
  mock?: boolean;
  error?: string;
  reason?: string;
  sdp?: string;
  model?: string;
};

export type RealtimeCallInput = {
  view: string;
  title: string;
  language: string;
  region: string;
  voice: string;
  voiceOn: boolean;
};

function eventText(event: Record<string, unknown>): string {
  const direct = event.transcript ?? event.delta ?? event.text;
  return typeof direct === "string" ? direct : "";
}

export function realtimeFailureReason(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error ?? "");
  const reason = error && typeof error === "object" && "reason" in error && typeof error.reason === "string" ? error.reason : "";
  const text = `${reason} ${message}`.toLowerCase();
  if (text.includes("mic") || text.includes("notallowed") || text.includes("permission")) return "mic";
  if (text.includes("auth") || text.includes("401") || text.includes("403") || text.includes("sign_in")) return "auth";
  if (text.includes("model")) return "model";
  if (text.includes("network") || text.includes("fetch") || text.includes("cors")) return "network";
  return "session";
}

async function waitForIce(pc: RTCPeerConnection): Promise<void> {
  if (pc.iceGatheringState === "complete") return;
  await new Promise<void>((resolve) => {
    const timer = window.setTimeout(resolve, 1200);
    pc.addEventListener("icegatheringstatechange", () => {
      if (pc.iceGatheringState === "complete") {
        window.clearTimeout(timer);
        resolve();
      }
    });
  });
}

async function waitForChannel(channel: RTCDataChannel): Promise<void> {
  if (channel.readyState === "open") return;
  await new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error("data_channel_timeout")), 8000);
    channel.addEventListener("open", () => {
      window.clearTimeout(timer);
      resolve();
    }, { once: true });
    channel.addEventListener("error", () => {
      window.clearTimeout(timer);
      reject(new Error("data_channel_error"));
    }, { once: true });
  });
}

function remoteAudioElement(): HTMLAudioElement {
  const shared = getAllayAudioElement();
  const audio = document.createElement("audio");
  audio.autoplay = true;
  audio.setAttribute("playsinline", "true");
  audio.setAttribute("webkit-playsinline", "true");
  audio.style.display = "none";
  document.body.appendChild(audio);
  if (shared) audio.muted = shared.muted;
  return audio;
}

export async function connectRealtime(options: {
  grant: SessionGrant;
  call: RealtimeCallInput;
  voiceOn: boolean;
  handlers: RealtimeHandlers;
}): Promise<RealtimeSession> {
  if (options.grant.mock || options.grant.mode === "demo") return connectMockRealtime(options.handlers, options.voiceOn);

  const mic = currentAllayMic() ?? (await ensureAllayMic());
  const pc = new RTCPeerConnection();
  const remoteAudio = remoteAudioElement();
  const audioTrack = mic.getAudioTracks()[0];
  const transceiver = pc.addTransceiver("audio", { direction: "sendrecv" });
  if (audioTrack) await transceiver.sender.replaceTrack(audioTrack);

  let channel: RTCDataChannel | null = null;
  let speaking = false;
  let levelPump = 0;
  let audioContext: AudioContext | null = null;

  const stopMeter = () => {
    if (levelPump) cancelAnimationFrame(levelPump);
    levelPump = 0;
  };

  const meter = (stream: MediaStream, onLevel?: (bands: AllaySpeechBands) => void) => {
    stopMeter();
    if (!onLevel) return;
    const Ctor = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    audioContext = audioContext ?? new Ctor();
    if (audioContext.state === "suspended") void audioContext.resume();
    const source = audioContext.createMediaStreamSource(stream);
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);
    // Analysis only. Remote speech plays from the unlocked audio element, even if this context stays suspended.
    const buffer = new Uint8Array(analyser.frequencyBinCount);
    const tick = () => {
      onLevel(bandsFromAnalyser(analyser, buffer));
      levelPump = requestAnimationFrame(tick);
    };
    levelPump = requestAnimationFrame(tick);
  };

  pc.ontrack = (event) => {
    const stream = event.streams[0] ?? new MediaStream([event.track]);
    remoteAudio.srcObject = stream;
    remoteAudio.muted = !options.voiceOn;
    void resumeAllayAudio();
    void remoteAudio.play().catch((error) => {
      console.warn("[Allay realtime] remote audio play failed", error);
      options.handlers.onError?.(String(error));
    });
    meter(stream, options.handlers.onLevel);
  };

  const send = (payload: unknown) => {
    if (channel?.readyState === "open") channel.send(JSON.stringify(payload));
  };

  channel = pc.createDataChannel("oai-events");
  channel.onmessage = (message) => {
    let event: Record<string, unknown> = {};
    try {
      event = JSON.parse(String(message.data)) as Record<string, unknown>;
    } catch {
      return;
    }
    const type = String(event.type ?? "");
    if (type === "input_audio_buffer.speech_started") {
      if (speaking) {
        send({ type: "response.cancel" });
        remoteAudio.pause();
        speaking = false;
        options.handlers.onAssistantSpeakStop?.();
      }
      options.handlers.onUserSpeechStart?.();
    }
    if (type === "input_audio_buffer.speech_stopped") options.handlers.onUserSpeechStop?.();
    if (type === "conversation.item.input_audio_transcription.delta" || type === "conversation.item.input_audio_transcription.completed") {
      options.handlers.onUserCaption?.(eventText(event), type.endsWith("completed"));
    }
    if (
      type === "response.output_audio_transcript.delta" ||
      type === "response.audio_transcript.delta" ||
      type === "response.output_text.delta" ||
      type === "response.text.delta"
    ) {
      options.handlers.onAssistantCaption?.(eventText(event), false);
    }
    if (
      type === "response.output_audio_transcript.done" ||
      type === "response.audio_transcript.done" ||
      type === "response.output_text.done" ||
      type === "response.text.done"
    ) {
      options.handlers.onAssistantCaption?.(eventText(event), true);
    }
    if (type === "output_audio_buffer.started" || type === "response.output_audio.delta") {
      if (!speaking) {
        speaking = true;
        void remoteAudio.play().catch(() => undefined);
        options.handlers.onAssistantSpeakStart?.();
      }
    }
    if (type === "output_audio_buffer.stopped" || type === "response.done") {
      if (speaking) {
        speaking = false;
        options.handlers.onAssistantSpeakStop?.();
      }
    }
    if (type === "error") {
      const detail = JSON.stringify(event.error ?? event);
      console.warn("[Allay realtime] server event", detail);
      options.handlers.onError?.(detail);
    }
  };

  const offer = await pc.createOffer();
  await pc.setLocalDescription(offer);
  await waitForIce(pc);
  const localSdp = pc.localDescription?.sdp || offer.sdp || "";
  const callPath = typeof window !== "undefined" && (window.location.pathname === "/dashboard/demo" || window.location.pathname.startsWith("/dashboard/demo/"))
    ? "/api/demo/realtime/call"
    : "/api/realtime/call";
  const response = await fetch(callPath, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...options.call, sdp: localSdp }),
  });
  const answer = (await response.json()) as { sdp?: string; error?: string; reason?: string; mode?: string };
  if (!response.ok || !answer.sdp) {
    pc.close();
    remoteAudio.remove();
    const failure = new Error(answer.reason || answer.error || `call_${response.status}`) as Error & { reason?: string };
    failure.reason = answer.reason || (response.status === 401 || response.status === 403 ? "auth" : "session");
    throw failure;
  }
  await pc.setRemoteDescription({ type: "answer", sdp: answer.sdp });
  await waitForChannel(channel);

  return {
    sendText: (text: string) => {
      send({
        type: "conversation.item.create",
        item: { type: "message", role: "user", content: [{ type: "input_text", text }] },
      });
      send({ type: "response.create" });
    },
    interrupt: () => {
      send({ type: "response.cancel" });
      remoteAudio.pause();
    },
    setMuted: (muted: boolean) => {
      remoteAudio.muted = muted || !options.voiceOn;
    },
    close: () => {
      stopMeter();
      remoteAudio.pause();
      remoteAudio.srcObject = null;
      remoteAudio.remove();
      channel?.close();
      pc.close();
      void audioContext?.close();
    },
  };
}

function connectMockRealtime(handlers: RealtimeHandlers, voiceOn: boolean): RealtimeSession {
  let closed = false;
  return {
    sendText: (text: string) => {
      if (closed) return;
      handlers.onUserCaption?.(text, true);
      handlers.onAssistantSpeakStart?.();
      const reply = voiceOn ? `I heard you. ${text}` : `Text reply: ${text}`;
      handlers.onAssistantCaption?.(reply, true);
      window.setTimeout(() => handlers.onAssistantSpeakStop?.(), 30);
    },
    interrupt: () => handlers.onAssistantSpeakStop?.(),
    setMuted: () => undefined,
    close: () => {
      closed = true;
    },
  };
}
