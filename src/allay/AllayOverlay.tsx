"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AllayCore } from "./AllayCore";
import { emitAllayCoreEvent } from "./allayCoreHost";
import {
  loadListenPref,
  loadMicGranted,
  loadVoicePref,
  saveListenPref,
  saveMicGranted,
  saveVoicePref,
  subscribeAllayPrefs,
} from "./prefs";
import {
  decodeGreetingClip,
  playDecodedGreeting,
  resumeAllayAudio,
  stopAllayPlayback,
  stopDecodedGreeting,
  unlockAllayAudio,
  watchAllayAudioVisibility,
} from "./audioSession";
import { beginAllaySpeechRequest, cancelAllaySpeechRequests, loadVoiceMode } from "../../lib/client/voiceMode";
import { loadGreetingClip, recentGreetingFailures } from "./greetingCache";
import { allayGreeting } from "./speechPlan";
import { SPEECH_ATTEMPTS, speechRetryDelay } from "./voiceRetry";
import { REALTIME_IDLE_MS, idleShouldEnd, isConversationEndPhrase } from "./conversation";
import { connectRealtime, realtimeFailureReason, type RealtimeHandlers, type RealtimeSession } from "./realtime";
import { createWakeListener, requestMicrophone, type WakeListener } from "./wakeListener";
import { ensureAllayMic } from "./micStream";
import { matchWakeWord } from "./wakeWord";
import "./allay.css";

export type AllayVoiceSettings = { voice: string; language: string; region: string };
export type AllayScreenContext = { view: string; title: string };
export type AllayOverlayTurn = { role: "you" | "allay"; text: string };

type CoreMode = "standby" | "listening" | "thinking" | "speaking" | "executing";

const VOICE_READY_NOTICE = "Allay is getting ready…";

function waitForVoiceRetry(attempt: number) {
  return new Promise((resolve) => window.setTimeout(resolve, speechRetryDelay(attempt)));
}

export function AllayOverlay({
  contextKey,
  onAsk,
  synthesize,
  voiceSettings,
  screenContext,
  onCommand,
  greeting = "I'm here. Say Allay, or ask me anything.",
  name = null,
  idleMs = REALTIME_IDLE_MS,
}: {
  contextKey: string;
  onAsk: (message: string, history: AllayOverlayTurn[]) => Promise<string>;
  synthesize?: (text: string) => Promise<string | null>;
  voiceSettings?: () => AllayVoiceSettings;
  screenContext?: () => AllayScreenContext;
  onCommand?: (message: string) => { reply: string; href?: string } | null;
  greeting?: string;
  name?: string | null;
  idleMs?: number;
}) {
  const spokenGreeting = allayGreeting(name);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [executing, setExecuting] = useState(false);
  const [thread, setThread] = useState<AllayOverlayTurn[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [listenOn, setListenOn] = useState(true);
  const [micReady, setMicReady] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [status, setStatus] = useState(greeting);
  const [notice, setNotice] = useState("");
  const [tapToHear, setTapToHear] = useState(false);
  const [openLink, setOpenLink] = useState("");
  const [lessonActive, setLessonActive] = useState(false);
  const pathname = usePathname();
  const demoPage = pathname === "/dashboard/demo" || pathname.startsWith("/dashboard/demo/");
  const appStorePage = pathname === "/apps" || pathname === "/apps/study" || pathname === "/apps/appearance" || pathname.startsWith("/apps/app/") || demoPage;
  const speakToken = useRef(0);
  const greetingTried = useRef("");
  const spokenGreetingRef = useRef(spokenGreeting);
  spokenGreetingRef.current = spokenGreeting;
  const threadRef = useRef(thread);
  const openRef = useRef(open);
  const speakingRef = useRef(speaking);
  const voiceRef = useRef(voiceOn);
  const listenOnRef = useRef(listenOn);
  const micReadyRef = useRef(micReady);
  const listenerRef = useRef<WakeListener | null>(null);
  const sessionRef = useRef<RealtimeSession | null>(null);
  const conversationRef = useRef(false);
  const liveVoiceRef = useRef(false);
  const answeredRef = useRef(false);
  const lastActivity = useRef(0);
  const idleTimer = useRef(0);
  const assistantCaption = useRef("");
  const userCaption = useRef("");
  threadRef.current = thread;
  openRef.current = open;
  speakingRef.current = speaking;
  voiceRef.current = voiceOn;
  listenOnRef.current = listenOn;
  micReadyRef.current = micReady;

  const coreState: CoreMode = speaking ? "speaking" : listening ? "listening" : executing ? "executing" : "standby";

  useEffect(() => {
    const sync = () => {
      setListenOn(loadListenPref());
      setMicReady(loadMicGranted());
      setVoiceOn(loadVoicePref());
    };
    sync();
    return subscribeAllayPrefs(sync);
  }, []);

  const contextRef = useRef(contextKey);
  if (contextRef.current !== contextKey) {
    contextRef.current = contextKey;
    setThread([]);
    setDraft("");
    setHistoryOpen(false);
    setStatus(greeting);
  }

  useEffect(() => {
    window.AllayCore?.setState(coreState);
    emitAllayCoreEvent({ type: "setState", state: coreState });
  }, [coreState]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") endConversation();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    const stopWatch = watchAllayAudioVisibility();
    const unlock = () => {
      void unlockAllayAudio().catch((error) => {
        console.warn("[Allay speech] audio unlock failed", error);
      });
    };
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    if (window.location.pathname !== "/apps" && window.location.pathname !== "/apps/study" && window.location.pathname !== "/apps/appearance" && !window.location.pathname.startsWith("/apps/app/")) void loadVoiceMode();
    const syncLesson = () => {
      const live = document.body.dataset.allayLesson === "live";
      setLessonActive(live);
      if (live) {
        stopWake();
        return;
      }
      if (liveVoiceRef.current && !conversationRef.current && listenOnRef.current && micReadyRef.current) startWake();
    };
    syncLesson();
    const lessonWatch = new MutationObserver(syncLesson);
    lessonWatch.observe(document.body, { attributes: true, attributeFilter: ["data-allay-lesson"] });
    return () => {
      stopWatch();
      lessonWatch.disconnect();
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      stopWake();
      closeSession();
      stopAllayPlayback();
    };
  }, []);

  useEffect(() => {
    if (conversationRef.current) return;
    if (!listenOn || document.body.dataset.allayLesson === "live") {
      stopWake();
      return;
    }
    if (appStorePage) {
      stopWake();
      return;
    }
    if (liveVoiceRef.current && micReady) startWake();
  }, [listenOn, micReady, appStorePage]);

  function currentVoice(): AllayVoiceSettings {
    return voiceSettings?.() ?? { voice: "coral", language: "English", region: "United States" };
  }

  function startWake() {
    if (appStorePage || !liveVoiceRef.current || conversationRef.current || lessonLive()) return;
    if (!listenerRef.current) {
      listenerRef.current = createWakeListener({
        onTranscript: (text, final) => handleWake(text, final),
        onError: (error) => {
          console.warn("[Allay wake]", error);
          if (error === "mic") setNotice("Microphone access is needed so Allay can hear you.");
        },
      });
    }
    if (listenerRef.current?.running()) return;
    listenerRef.current?.start();
  }

  function stopWake() {
    listenerRef.current?.stop();
  }

  function pauseWake() {
    listenerRef.current?.pause();
  }

  async function preloadGreeting() {
    const settings = currentVoice();
    const greetingText = spokenGreetingRef.current;
    const key = `${settings.voice}:${settings.language}:${greetingText}`;
    if (greetingTried.current === key) return;
    greetingTried.current = key;
    beginAllaySpeechRequest();
    const url = await loadGreetingClip(settings.voice, settings.language, greetingText, synthesize);
    if (url) await decodeGreetingClip(url);
  }

  useEffect(() => {
    greetingTried.current = "";
  }, [spokenGreeting]);

  function touchActivity() {
    lastActivity.current = Date.now();
  }

  function armIdle() {
    if (idleTimer.current) window.clearInterval(idleTimer.current);
    idleTimer.current = window.setInterval(() => {
      if (!conversationRef.current) return;
      if (idleShouldEnd(lastActivity.current, Date.now(), speakingRef.current, idleMs)) endConversation();
    }, 1000);
  }

  function closeSession() {
    if (idleTimer.current) window.clearInterval(idleTimer.current);
    idleTimer.current = 0;
    sessionRef.current?.close();
    sessionRef.current = null;
    conversationRef.current = false;
  }

  function lessonLive(): boolean {
    return document.body.dataset.allayLesson === "live";
  }

  function endConversation() {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    speakToken.current += 1;
    cancelAllaySpeechRequests();
    if (!lessonLive()) {
      stopDecodedGreeting();
      stopAllayPlayback();
    }
    closeSession();
    setListening(false);
    setSpeaking(false);
    setExecuting(false);
    setOpen(false);
    answeredRef.current = false;
    setNotice("");
    setTapToHear(false);
    setOpenLink("");
    setStatus(greeting);
    window.AllayCore?.setAudioLevel(0);
    if (liveVoiceRef.current && listenOnRef.current && micReadyRef.current && !lessonLive()) {
      listenerRef.current?.resume();
      startWake();
    }
  }

  function openHome(nextStatus: string) {
    setOpen(true);
    setStatus(nextStatus);
  }

  async function loadSpokenClip(text: string): Promise<string | null> {
    if (!synthesize) return null;
    const settings = currentVoice();
    if (text === spokenGreetingRef.current) {
      return loadGreetingClip(settings.voice, settings.language, text, synthesize);
    }
    return synthesize(text);
  }

  function beginSpeaking() {
    speakingRef.current = true;
    setSpeaking(true);
  }

  function finishSpeaking() {
    speakingRef.current = false;
    setSpeaking(false);
    touchActivity();
  }

  function showSpokenReply(text: string) {
    setStatus(text);
    beginSpeaking();
    setListening(false);
    setNotice("Speaking…");
  }

  function stopSpeechForNewQuestion() {
    speakToken.current += 1;
    cancelAllaySpeechRequests();
    stopDecodedGreeting();
    stopAllayPlayback();
    finishSpeaking();
    setNotice((current) => (current === VOICE_READY_NOTICE || current === "Speaking…" ? "" : current));
    window.AllayCore?.setAudioLevel(0);
  }

  async function playClipWithRetry(text: string, token: number, reuseDecoded: boolean): Promise<"played" | "blocked" | "failed" | "stale"> {
    let played: "played" | "missing" | "blocked" = "missing";
    const onStarted = () => {
      if (token !== speakToken.current) return;
      showSpokenReply(text);
    };
    if (reuseDecoded) {
      played = await playDecodedGreeting((bands) => window.AllayCore?.setAudioLevel(bands.level, bands), onStarted);
      if (token !== speakToken.current) return "stale";
      if (played === "played" || played === "blocked") {
        setStatus(text);
        setNotice((current) => (current === "Speaking…" || current === VOICE_READY_NOTICE ? "" : current));
        return played;
      }
    }
    setStatus(text);
    setSpeaking(true);
    setNotice("Speaking…");
    const settings = currentVoice();
    const priorFailures = text === spokenGreetingRef.current
      ? recentGreetingFailures(settings.voice, settings.language, text)
      : 0;
    for (let attempt = Math.min(priorFailures, SPEECH_ATTEMPTS); attempt < SPEECH_ATTEMPTS; attempt++) {
      if (attempt > 0) await waitForVoiceRetry(attempt - 1);
      if (token !== speakToken.current) return "stale";
      const url = await loadSpokenClip(text).catch(() => null);
      if (token !== speakToken.current) return "stale";
      if (url) {
        await decodeGreetingClip(url);
        played = await playDecodedGreeting((bands) => window.AllayCore?.setAudioLevel(bands.level, bands), onStarted);
        if (token !== speakToken.current) return "stale";
        if (played === "played" || played === "blocked") {
          setStatus(text);
          if (played === "played") setNotice((current) => (current === "Speaking…" || current === VOICE_READY_NOTICE ? "" : current));
          else setNotice((current) => (current === VOICE_READY_NOTICE ? "" : current));
          return played;
        }
      }
    }
    setNotice((current) => (current === VOICE_READY_NOTICE || current === "Speaking…" ? "" : current));
    setStatus(text);
    return "failed";
  }

  async function playGreeting() {
    if (!voiceRef.current) return;
    const token = ++speakToken.current;
    beginAllaySpeechRequest();
    beginSpeaking();
    const greetingText = spokenGreetingRef.current;
    setStatus(greetingText);
    await resumeAllayAudio();
    const played = await playClipWithRetry(greetingText, token, true);
    if (played === "stale" || token !== speakToken.current) return;
    if (played === "blocked") setTapToHear(true);
    if (played === "failed") {
      await loadVoiceMode();
      if (token !== speakToken.current) return;
      setNotice("voice unavailable");
      setStatus(greetingText);
    }
    finishSpeaking();
    window.AllayCore?.setAudioLevel(0);
    if (conversationRef.current && threadRef.current.length === 0 && !answeredRef.current) {
      setListening(true);
      setStatus(userCaption.current || "Listening…");
    }
  }

  async function startConversation(firstQuestion?: string) {
    liveVoiceRef.current = !appStorePage;
    const micReadyNow = appStorePage ? Promise.resolve() : ensureAllayMic();
    pauseWake();
    conversationRef.current = true;
    answeredRef.current = Boolean(firstQuestion);
    touchActivity();
    armIdle();
    openHome(firstQuestion ? firstQuestion : spokenGreetingRef.current);
    setListening(true);
    setNotice("");
    const settings = currentVoice();
    const screen = screenContext?.() ?? { view: "store", title: "" };
    const greetingPlay = firstQuestion ? Promise.resolve() : playGreeting();
    const call = {
      view: screen.view,
      title: screen.title,
      language: settings.language,
      region: settings.region,
      voice: settings.voice,
      voiceOn: voiceRef.current,
    };
    try {
      await micReadyNow;
      let lastError: unknown = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const response = await fetch(demoPage ? "/api/demo/realtime/session" : "/api/realtime/session", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(call),
          });
          const grant = (await response.json()) as { value?: string; mode?: string; mock?: boolean; error?: string; reason?: string; message?: string; maxSeconds?: number };
          if (grant.message) {
            setNotice(grant.message);
            const failure = new Error(grant.message) as Error & { reason?: string };
            failure.reason = "demo";
            throw failure;
          }
          if (grant.maxSeconds) {
            window.setTimeout(() => endConversation(), grant.maxSeconds * 1000);
          }
          if (grant.mode === "text" || grant.reason === "demo") {
            const failure = new Error("demo") as Error & { reason?: string };
            failure.reason = "demo";
            throw failure;
          }
          if (grant.mode === "demo") {
            const session = await connectRealtime({ grant: { mock: true, mode: "demo" }, call, voiceOn: voiceRef.current, handlers: conversationHandlers() });
            sessionRef.current = session;
            if (firstQuestion) session.sendText(firstQuestion);
            lastError = null;
            break;
          }
          if (!response.ok || !grant.value) {
            const failure = new Error(grant.reason || grant.error || `session_${response.status}`) as Error & { reason?: string };
            failure.reason = grant.reason || (response.status === 401 || response.status === 403 ? "auth" : "session");
            throw failure;
          }
          const session = await connectRealtime({
            grant,
            call,
            voiceOn: voiceRef.current,
            handlers: conversationHandlers(),
          });
          sessionRef.current = session;
          if (firstQuestion) session.sendText(firstQuestion);
          lastError = null;
          break;
        } catch (error) {
          lastError = error;
          console.warn("[Allay realtime] attempt failed", attempt + 1, error);
          const reason = error && typeof error === "object" && "reason" in error ? String(error.reason) : "";
          if (reason === "demo") break;
          if (attempt < 2) await new Promise((resolve) => window.setTimeout(resolve, 280 * (attempt + 1)));
        }
      }
      if (lastError) throw lastError;
    } catch (error) {
      console.warn("[Allay realtime] session failed", error);
      const reason = error && typeof error === "object" && "reason" in error ? String(error.reason) : "";
      if (reason !== "demo") setNotice(`Realtime voice unavailable (${realtimeFailureReason(error)})`);
      await greetingPlay;
      if (firstQuestion) await backupAnswer(firstQuestion);
      else if (threadRef.current.length === 0 && !answeredRef.current) {
        setListening(true);
        setStatus("Listening…");
      }
      return;
    }
    await greetingPlay;
  }

  function conversationHandlers(): RealtimeHandlers {
    return {
          onUserSpeechStart: () => {
            touchActivity();
            stopDecodedGreeting();
            setSpeaking(false);
            setListening(true);
            window.AllayCore?.pulseCommand(0.7);
          },
          onUserSpeechStop: () => {
            touchActivity();
            setListening(false);
          },
          onUserCaption: (text, final) => {
            touchActivity();
            userCaption.current = final ? text : `${userCaption.current} ${text}`.trim();
            setStatus(userCaption.current || text);
            if (final && text) {
              setThread((current) => [...current, { role: "you", text }]);
              userCaption.current = "";
              if (isConversationEndPhrase(text)) endConversation();
              else runCommand(text, true);
            }
          },
          onAssistantCaption: (text, final) => {
            touchActivity();
            assistantCaption.current = final ? text : `${assistantCaption.current}${text}`;
            setStatus(assistantCaption.current || text);
            if (final && assistantCaption.current) {
              const reply = assistantCaption.current;
              assistantCaption.current = "";
              setThread((current) => [...current, { role: "allay", text: reply }]);
            }
          },
          onAssistantSpeakStart: () => {
            touchActivity();
            stopDecodedGreeting();
            setListening(false);
            beginSpeaking();
            setExecuting(true);
            window.AllayCore?.pulseCommand(1);
            window.setTimeout(() => setExecuting(false), 280);
          },
          onAssistantSpeakStop: () => {
            finishSpeaking();
            setListening(true);
            window.AllayCore?.setAudioLevel(0);
          },
          onLevel: (bands) => window.AllayCore?.setAudioLevel(bands.level, bands),
          onError: (reason) => console.warn("[Allay realtime]", reason),
    };
  }

  async function backupAnswer(message: string) {
    stopSpeechForNewQuestion();
    setStatus(message);
    let reply = "";
    try {
      reply = (await onAsk(message, threadRef.current.slice(-8))).trim();
    } catch (error) {
      console.warn("[Allay speech] help request failed", error);
    }
    if (!reply) reply = "I could not answer that just now.";
    answeredRef.current = true;
    threadRef.current = [...threadRef.current, { role: "you", text: message }, { role: "allay", text: reply }];
    setThread(threadRef.current);
    setStatus(reply);
    if (!voiceRef.current || lessonLive()) return;
    beginSpeaking();
    const token = ++speakToken.current;
    beginAllaySpeechRequest();
    await loadVoiceMode();
    const played = await playClipWithRetry(reply, token, false);
    if (played === "stale" || token !== speakToken.current) return;
    if (played === "blocked") setTapToHear(true);
    if (played === "failed") setNotice("voice unavailable");
    else setNotice((current) => (current === VOICE_READY_NOTICE || current === "Speaking…" ? "" : current));
    finishSpeaking();
    window.AllayCore?.setAudioLevel(0);
  }

  function runCommand(message: string, alreadyRecorded = false): boolean {
    const command = onCommand?.(message);
    if (!command) return false;
    answeredRef.current = true;
    threadRef.current = alreadyRecorded
      ? [...threadRef.current, { role: "allay", text: command.reply }]
      : [...threadRef.current, { role: "you", text: message }, { role: "allay", text: command.reply }];
    setThread(threadRef.current);
    setStatus(command.reply);
    if (command.href) {
      const opened = window.open(command.href, "_blank", "noopener,noreferrer");
      if (!opened) setOpenLink(command.href);
    }
    return true;
  }

  async function send(text: string) {
    const message = text.replace(/\s+/g, " ").trim().slice(0, 800);
    if (message.length < 2) return;
    setDraft("");
    if (isConversationEndPhrase(message)) {
      endConversation();
      return;
    }
    touchActivity();
    stopSpeechForNewQuestion();
    if (runCommand(message)) return;
    if (sessionRef.current) {
      answeredRef.current = true;
      threadRef.current = [...threadRef.current, { role: "you", text: message }];
      setThread(threadRef.current);
      setStatus(message);
      sessionRef.current.sendText(message);
      return;
    }
    if (lessonLive()) {
      conversationRef.current = true;
      openHome(message);
      await backupAnswer(message);
      return;
    }
    if (!conversationRef.current) await startConversation(message);
    else await backupAnswer(message);
  }

  function handleWake(text: string, final: boolean) {
    if (!text || !final || conversationRef.current || lessonLive()) return;
    const wake = matchWakeWord(text);
    if (!wake.woke) return;
    void unlockAllayAudio();
    if (wake.rest.length >= 2) {
      void startConversation(wake.rest).then(() => {
        runCommand(wake.rest);
      });
    } else void startConversation();
  }

  async function enableListen() {
    if (appStorePage) return;
    const granted = await requestMicrophone();
    if (!granted) {
      setNotice("Microphone access is needed so Allay can hear you.");
      return;
    }
    liveVoiceRef.current = true;
    saveMicGranted(true);
    saveListenPref(true);
    setMicReady(true);
    setListenOn(true);
    startWake();
  }

  const caption = status || greeting;

  return (
    <>
      <div className={open ? "allay-home is-open" : "allay-home"} data-testid="allay-home" aria-hidden={!open} />
      <button
        type="button"
        className={open ? "allay-core-orb mode-home" : "allay-core-orb mode-corner"}
        data-testid="allay-open"
        data-tour="allay"
        aria-label="Open Allay"
        aria-expanded={open}
        onClick={(event) => {
          event.currentTarget.blur();
          void unlockAllayAudio().then(() => {
            if (!greetingTried.current) void preloadGreeting();
          });
          if (!open && lessonLive()) {
            conversationRef.current = true;
            openHome("I'm Allay. Ask about Allay Talk, your plan, or practice.");
            setListening(false);
            return;
          }
          if (!appStorePage) {
            void ensureAllayMic().then(() => {
              saveMicGranted(true);
              setMicReady(true);
            }).catch(() => undefined);
          }
          if (!open) void startConversation();
        }}
      >
        <AllayCore state={coreState} />
      </button>
      {listenOn && !micReady && !open && !lessonActive && !appStorePage ? (
        <button type="button" className="allay-enable-pill" data-testid="allay-enable-listen" onClick={() => void enableListen()}>
          Enable &apos;Hey Allay&apos;
        </button>
      ) : null}
      {open ? (
        <>
          <button type="button" className="allay-home-close" data-testid="allay-close" onClick={endConversation}>
            Back
          </button>
          {listenOn && !micReady && !appStorePage ? (
            <button type="button" className="allay-panel-enable" data-testid="allay-panel-enable" onClick={() => void enableListen()}>
              Enable &apos;Hey Allay&apos;
            </button>
          ) : null}
          {notice ? <p className="allay-backup-note" data-testid="allay-backup-note">{notice}</p> : null}
          {openLink ? (
            <a className="allay-tap-hear" data-testid="allay-open-link" href={openLink} target="_blank" rel="noopener noreferrer">
              Open Allay Business Template
            </a>
          ) : null}
          {tapToHear ? (
            <button
              type="button"
              className="allay-tap-hear"
              data-testid="allay-tap-hear"
              onClick={() => {
                void unlockAllayAudio().then(() => {
                  setTapToHear(false);
                  void playGreeting();
                });
              }}
            >
              Tap to hear Allay
            </button>
          ) : null}
          {historyOpen ? (
            <div className="allay-history" data-testid="allay-thread">
              {thread.map((item, index) => (
                <p className={item.role === "you" ? "you" : undefined} key={`${item.role}-${index}`}>
                  {item.text}
                </p>
              ))}
            </div>
          ) : null}
          <p className={historyOpen ? "allay-greeting is-history-open" : "allay-greeting"} data-testid="allay-status">
            {historyOpen ? null : <strong>{caption}</strong>}
            {thread.length > 0 ? (
              <button type="button" className="allay-history-toggle" onClick={() => setHistoryOpen((value) => !value)}>
                {historyOpen ? "Hide history" : "Show history"}
              </button>
            ) : null}
          </p>
          <form
            className="allay-conversation-bar"
            data-testid="allay-panel"
            onSubmit={(event) => {
              event.preventDefault();
              void send(draft);
            }}
          >
            <button
              type="button"
              className={listening ? "allay-icon-btn is-on" : "allay-icon-btn"}
              data-testid="allay-listen"
              aria-label={listening ? "Listening" : "Start conversation"}
              onClick={() => {
                if (lessonLive()) return;
                if (!conversationRef.current) void startConversation();
              }}
            >
              {listening ? "●" : "◉"}
            </button>
            <input
              data-testid="allay-input"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Speak or type to Allay..."
              aria-label="Speak or type to Allay"
              maxLength={800}
            />
            <button type="submit" className="allay-icon-btn send" data-testid="allay-send" disabled={draft.trim().length < 2} aria-label="Send">
              ↑
            </button>
            <button
              type="button"
              className={voiceOn ? "allay-voice-toggle is-on" : "allay-voice-toggle"}
              data-testid="allay-voice"
              onClick={() => {
                const next = !voiceOn;
                saveVoicePref(next);
                setVoiceOn(next);
                sessionRef.current?.setMuted(!next);
                if (!next) {
                  stopDecodedGreeting();
                }
              }}
            >
              {voiceOn ? "Voice on" : "Voice off"}
            </button>
            <button
              type="button"
              className={listenOn ? "allay-voice-toggle is-on" : "allay-voice-toggle"}
              data-testid="allay-listen-pref"
              onClick={() => {
                const next = !listenOn;
                saveListenPref(next);
                setListenOn(next);
                if (next && !micReady) void enableListen();
              }}
            >
              {listenOn ? "Wake on" : "Wake off"}
            </button>
          </form>
        </>
      ) : null}
    </>
  );
}

export function AllayProvider(props: Parameters<typeof AllayOverlay>[0]) {
  return <AllayOverlay {...props} />;
}
