import { PipecatClient } from "@pipecat-ai/client-js";
import { SmallWebRTCTransport, WavMediaManager } from "@pipecat-ai/small-webrtc-transport";
import { invoke } from "@tauri-apps/api/core";
import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { INITIAL_SESSION_STATE, sessionReducer, type TalkMode } from "./core/session";
import { waitForEngine } from "./engine";
import { listenAudioChanged } from "./lib/settingsApi";

function formatError(value: any): string {
  const data = value?.data ?? value;
  if (typeof data === "string") return data;
  if (data?.error) {
    return typeof data.error === "string" ? data.error : JSON.stringify(data.error);
  }
  if (data?.message) return String(data.message);
  try {
    return JSON.stringify(data);
  } catch {
    return "Speech engine error.";
  }
}

interface LevelMeter {
  context: AudioContext;
  source: MediaStreamAudioSourceNode;
  analyser: AnalyserNode;
  sink: GainNode;
  track: MediaStreamTrack;
  data: Float32Array<ArrayBuffer>;
  frame: number;
  active: boolean;
  smoothed: number;
  kind: "user" | "bot";
}

const MIC_STORAGE_KEY = "siva.micDeviceId";
const SPEAKER_STORAGE_KEY = "siva.speakerDeviceId";
const TALK_MODE_STORAGE_KEY = "siva.talkMode";
const PSEUDO_MIC_IDS = new Set(["default", "communications"]);

function readSavedMic(): string {
  try {
    return window.localStorage.getItem(MIC_STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

function saveMic(id: string): void {
  try {
    if (id) window.localStorage.setItem(MIC_STORAGE_KEY, id);
    else window.localStorage.removeItem(MIC_STORAGE_KEY);
  } catch {}
}

function readSavedSpeaker(): string {
  try {
    return window.localStorage.getItem(SPEAKER_STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

function saveSpeaker(id: string): void {
  try {
    if (id) window.localStorage.setItem(SPEAKER_STORAGE_KEY, id);
    else window.localStorage.removeItem(SPEAKER_STORAGE_KEY);
  } catch {}
}

function readSavedTalkMode(): TalkMode {
  try {
    return window.localStorage.getItem(TALK_MODE_STORAGE_KEY) === "handsfree"
      ? "handsfree"
      : "ptt";
  } catch {
    return "ptt";
  }
}

function saveTalkMode(mode: TalkMode): void {
  try {
    window.localStorage.setItem(TALK_MODE_STORAGE_KEY, mode);
  } catch {}
}

function normalizeMics(devices: MediaDeviceInfo[]): MediaDeviceInfo[] {
  return devices.filter(
    (device) =>
      device.kind === "audioinput" &&
      device.deviceId.length > 0 &&
      !PSEUDO_MIC_IDS.has(device.deviceId)
  );
}

function normalizeSpeakers(devices: MediaDeviceInfo[]): MediaDeviceInfo[] {
  return devices.filter(
    (device) =>
      device.kind === "audiooutput" &&
      device.deviceId.length > 0 &&
      !PSEUDO_MIC_IDS.has(device.deviceId)
  );
}

function supportsSpeakerSelection(): boolean {
  return (
    typeof HTMLMediaElement !== "undefined" && "setSinkId" in HTMLMediaElement.prototype
  );
}

async function applySpeaker(audio: HTMLAudioElement, id: string): Promise<void> {
  if (!supportsSpeakerSelection()) return;
  try {
    await audio.setSinkId(id || "");
  } catch {}
}

async function requestMicPermission(): Promise<void> {
  if (!navigator.mediaDevices?.getUserMedia) return;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((track) => track.stop());
  } catch {}
}

async function applyTransportMic(transport: SmallWebRTCTransport, id: string): Promise<void> {
  try {
    if (id) {
      const hasMic = (devices: MediaDeviceInfo[]) =>
        normalizeMics(devices).some((mic) => mic.deviceId === id);
      let devices = await transport.getAllMics();
      if (!hasMic(devices)) {
        if (devices.length === 0 || devices.some((mic) => !mic.label)) {
          await requestMicPermission();
          devices = await transport.getAllMics();
        }
        if (!hasMic(devices)) return;
      }
    }
    await transport.updateMic(id);
  } catch {}
}

export function useVoice() {
  const [state, dispatch] = useReducer(sessionReducer, INITIAL_SESSION_STATE);
  const [levels, setLevels] = useState({ user: 0, bot: 0 });
  const [mics, setMics] = useState<MediaDeviceInfo[]>([]);
  const [speakers, setSpeakers] = useState<MediaDeviceInfo[]>([]);
  const selectedMic = useRef(readSavedMic());
  const [micId, setMicId] = useState(selectedMic.current);
  const selectedSpeaker = useRef(readSavedSpeaker());
  const [speakerId, setSpeakerId] = useState(selectedSpeaker.current);
  const [speakerSelectionSupported] = useState(() => supportsSpeakerSelection());
  const [talkMode, setTalkModeState] = useState<TalkMode>(readSavedTalkMode);
  const talkModeRef = useRef(talkMode);
  const sessionMode = useRef<TalkMode>("ptt");
  const holding = useRef(false);
  const client = useRef<PipecatClient | undefined>(undefined);
  const transportRef = useRef<SmallWebRTCTransport | null>(null);
  const appliedMic = useRef("");
  const ready = useRef(false);
  const screen = useRef(false);
  const muted = useRef(false);
  const speaker = useRef(new Audio());
  const micMeter = useRef<LevelMeter | null>(null);
  const botMeter = useRef<LevelMeter | null>(null);

  useEffect(() => {
    screen.current = state.screenEnabled;
  }, [state.screenEnabled]);

  const refreshDevices = useCallback(async (requestPermission = false) => {
    const readMics = async (): Promise<MediaDeviceInfo[]> => {
      const current = client.current;
      if (current) {
        try {
          return normalizeMics(await current.getAllMics());
        } catch {}
      }
      if (!navigator.mediaDevices?.enumerateDevices) return [];
      try {
        return normalizeMics(await navigator.mediaDevices.enumerateDevices());
      } catch {
        return [];
      }
    };
    const readSpeakers = async (): Promise<MediaDeviceInfo[]> => {
      if (!navigator.mediaDevices?.enumerateDevices) return [];
      try {
        return normalizeSpeakers(await navigator.mediaDevices.enumerateDevices());
      } catch {
        return [];
      }
    };

    let micList = await readMics();
    let speakerList = await readSpeakers();
    if (
      requestPermission &&
      (micList.length === 0 ||
        micList.some((mic) => !mic.label) ||
        speakerList.length === 0 ||
        speakerList.some((device) => !device.label))
    ) {
      await requestMicPermission();
      micList = await readMics();
      speakerList = await readSpeakers();
    }
    setMics(micList);
    setSpeakers(speakerList);
  }, []);

  useEffect(() => {
    const sync = () => {
      const nextMic = readSavedMic();
      if (selectedMic.current !== nextMic) {
        selectedMic.current = nextMic;
        setMicId(nextMic);
        if (client.current && ready.current && !muted.current) {
          appliedMic.current = nextMic;
          client.current.updateMic(nextMic);
        }
      }
      const nextSpeaker = readSavedSpeaker();
      if (selectedSpeaker.current !== nextSpeaker) {
        selectedSpeaker.current = nextSpeaker;
        setSpeakerId(nextSpeaker);
        void applySpeaker(speaker.current, nextSpeaker);
      }
      const nextMode = readSavedTalkMode();
      if (talkModeRef.current !== nextMode) {
        talkModeRef.current = nextMode;
        setTalkModeState(nextMode);
      }
    };
    const offAudio = listenAudioChanged(sync);
    const offStorage = (event: StorageEvent) => {
      if (!event.key || event.key.startsWith("siva.")) sync();
    };
    window.addEventListener("storage", offStorage);
    return () => {
      offAudio();
      window.removeEventListener("storage", offStorage);
    };
  }, []);

  useEffect(() => {
    void refreshDevices(false);
    const mediaDevices = navigator.mediaDevices;
    if (!mediaDevices?.addEventListener) return;
    const handleDeviceChange = () => {
      void refreshDevices(false);
    };
    mediaDevices.addEventListener("devicechange", handleDeviceChange);
    return () => mediaDevices.removeEventListener("devicechange", handleDeviceChange);
  }, [refreshDevices]);

  function stopMeter(ref: { current: LevelMeter | null }) {
    const meter = ref.current;
    if (!meter) return;
    ref.current = null;
    meter.active = false;
    window.cancelAnimationFrame(meter.frame);
    try {
      meter.source.disconnect();
      meter.analyser.disconnect();
      meter.sink.disconnect();
    } catch {}
    void meter.context.close().catch(() => {});
  }

  function startMeter(
    ref: { current: LevelMeter | null },
    track: MediaStreamTrack,
    kind: "user" | "bot"
  ) {
    const existing = ref.current;
    if (existing && existing.track === track && existing.track.readyState === "live") return;
    stopMeter(ref);
    const AudioCtor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return;
    try {
      const context = new AudioCtor();
      const source = context.createMediaStreamSource(new MediaStream([track]));
      const analyser = context.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.2;
      const sink = context.createGain();
      sink.gain.value = 0;
      source.connect(analyser);
      analyser.connect(sink);
      sink.connect(context.destination);
      void context.resume().catch(() => {});

      const meter: LevelMeter = {
        context,
        source,
        analyser,
        sink,
        track,
        data: new Float32Array(analyser.fftSize),
        frame: 0,
        active: true,
        smoothed: 0,
        kind,
      };
      ref.current = meter;

      const measure = () => {
        if (!meter.active) return;
        meter.analyser.getFloatTimeDomainData(meter.data);
        let sum = 0;
        for (let i = 0; i < meter.data.length; i++) {
          sum += meter.data[i] * meter.data[i];
        }
        const rms = Math.sqrt(sum / meter.data.length);
        const gate = rms < 0.012 ? 0 : Math.min(1, rms * 4.2);
        const next = gate > meter.smoothed ? gate : meter.smoothed * 0.82 + gate * 0.18;
        meter.smoothed = next;
        const live =
          meter.track.readyState === "live" &&
          (meter.kind === "bot" || meter.track.enabled);
        const level = live ? next : 0;
        setLevels((prev) =>
          Math.abs(prev[meter.kind] - level) < 0.005
            ? prev
            : { ...prev, [meter.kind]: level }
        );
        meter.frame = window.requestAnimationFrame(measure);
      };
      meter.frame = window.requestAnimationFrame(measure);
    } catch {
      stopMeter(ref);
    }
  }

  function stopMicMeter() {
    stopMeter(micMeter);
  }

  function startMicMeter(track: MediaStreamTrack) {
    startMeter(micMeter, track, "user");
  }

  function stopBotMeter() {
    stopMeter(botMeter);
  }

  function startBotMeter(track: MediaStreamTrack) {
    startMeter(botMeter, track, "bot");
  }

  useEffect(() => {
    return () => {
      const old = client.current;
      client.current = undefined;
      transportRef.current = null;
      appliedMic.current = "";
      stopMicMeter();
      stopBotMeter();
      speaker.current.srcObject = null;
      void old?.disconnect().catch(() => {});
    };
  }, []);

  async function stop() {
    const old = client.current;
    client.current = undefined;
    transportRef.current = null;
    appliedMic.current = "";
    ready.current = false;
    muted.current = false;
    holding.current = false;
    stopMicMeter();
    stopBotMeter();
    speaker.current.srcObject = null;
    setLevels({ user: 0, bot: 0 });
    dispatch({ type: "STOP_REQUESTED" });
    try {
      await old?.disconnect();
    } catch {}
  }

  async function goLive() {
    const mode = talkModeRef.current;
    console.info("[SIVA] going live", mode);
    sessionMode.current = mode;
    holding.current = false;
    dispatch({ type: "START_REQUESTED", mode });
    const transport = new SmallWebRTCTransport({ mediaManager: new WavMediaManager() });
    const current = new PipecatClient({
      transport,
      enableMic: !muted.current && mode !== "ptt",
      enableCam: false,
      callbacks: {
        onBotReady: () => {
          if (client.current !== current) return;
          console.info("[SIVA] bot ready");
          ready.current = true;
          current.sendClientMessage("screen", { on: screen.current });
          current.sendClientMessage("mute", { muted: muted.current });
          const localTrack = current.tracks().local.audio;
          if (localTrack && (mode !== "ptt" || holding.current)) startMicMeter(localTrack);
          if (mode === "ptt") {
            syncMicGate();
          } else if (!muted.current) {
            const preferred = selectedMic.current;
            const actualId = localTrack?.getSettings().deviceId;
            const needsSwitch = preferred
              ? actualId !== preferred
              : appliedMic.current !== preferred;
            if (needsSwitch) {
              appliedMic.current = preferred;
              void applyTransportMic(transport, preferred);
            }
          }
          dispatch({ type: "SESSION_READY" });
        },
        onTrackStarted: (track, participant) => {
          if (client.current !== current) return;
          if (track.kind !== "audio") return;
          console.info("[SIVA] audio track started", participant?.local ? "local" : "remote");
          if (participant?.local) {
            startMicMeter(track);
            return;
          }
          speaker.current.autoplay = true;
          speaker.current.srcObject = new MediaStream([track]);
          void speaker.current.play().catch(() => {});
          void applySpeaker(speaker.current, selectedSpeaker.current);
          startBotMeter(track);
        },
        onTrackStopped: (track, participant) => {
          if (client.current !== current) return;
          if (track.kind !== "audio") return;
          console.info("[SIVA] audio track stopped", participant?.local ? "local" : "remote");
          if (participant?.local) {
            if (micMeter.current?.track === track) {
              stopMicMeter();
              setLevels((prev) => (prev.user === 0 ? prev : { ...prev, user: 0 }));
            }
            return;
          }
          if (botMeter.current?.track === track) {
            stopBotMeter();
            setLevels((prev) => (prev.bot === 0 ? prev : { ...prev, bot: 0 }));
          }
        },
        onAvailableMicsUpdated: (devices) => {
          if (client.current !== current) return;
          setMics(normalizeMics(devices));
        },
        onBotStartedSpeaking: () => {
          if (client.current !== current) return;
          console.info("[SIVA] bot started speaking");
          dispatch({ type: "SET_STATUS", status: "Speaking" });
        },
        onBotStoppedSpeaking: () => {
          if (client.current !== current) return;
          console.info("[SIVA] bot stopped speaking");
          dispatch({ type: "SET_STATUS", status: "Listening" });
        },
        onUserStartedSpeaking: () => {
          if (client.current !== current) return;
          console.info("[SIVA] user started speaking");
          dispatch({ type: "ASSISTANT_INTERRUPT" });
          dispatch({ type: "SET_STATUS", status: "Hearing you" });
        },
        onUserStoppedSpeaking: () => {
          if (client.current !== current) return;
          console.info("[SIVA] user stopped speaking");
          dispatch({ type: "SET_STATUS", status: "Thinking" });
        },
        onBotInterrupted: () => {
          if (client.current !== current) return;
          console.info("[SIVA] bot interrupted");
          dispatch({ type: "ASSISTANT_INTERRUPT" });
        },
        onClientUserAudioLevel: (level) => {
          if (client.current !== current || muted.current || micMeter.current) return;
          const next = Math.min(1, Math.max(0, level));
          setLevels((prev) => (Math.abs(prev.user - next) < 0.01 ? prev : { ...prev, user: next }));
        },
        onClientBotAudioLevel: (level) => {
          if (client.current !== current || botMeter.current) return;
          const next = Math.min(1, Math.max(0, level));
          setLevels((prev) => (Math.abs(prev.bot - next) < 0.01 ? prev : { ...prev, bot: next }));
        },
        onError: (message) => {
          if (client.current !== current) return;
          console.error("[SIVA] error", message);
          void fail(formatError(message));
        },
        onServerMessage: (data) => {
          if (client.current !== current) return;
          if (data?.type === "turn") {
            console.info("[SIVA] turn", data.state);
            if (data.state === "idle") {
              dispatch({ type: "SET_STATUS", status: "Listening" });
            }
            return;
          }
          if (data?.type !== "transcript") return;
          const text = typeof data.text === "string" ? data.text : "";
          const final = Boolean(data.final);
          const language = typeof data.language === "string" ? data.language : undefined;
          console.info(
            `[SIVA] ${data.role} ${final ? "final" : "delta"}:`,
            text,
            language ? `(${language})` : ""
          );

          if (data.role === "user") {
            if (final) {
              dispatch({ type: "USER_FINAL", text, language });
            } else {
              dispatch({ type: "USER_INTERIM", text, language });
            }
            return;
          }

          if (data.role === "assistant") {
            if (!final && !text) {
              dispatch({ type: "ASSISTANT_INTERRUPT" });
              return;
            }
            if (final) {
              dispatch({ type: "ASSISTANT_FINAL", text });
            } else {
              dispatch({ type: "ASSISTANT_DELTA", text, mode: "replace" });
            }
          }
        },
        onDisconnected: () => {
          if (client.current === current) {
            console.info("[SIVA] disconnected");
            void stop();
          }
        },
      },
    });

    client.current = current;
    transportRef.current = transport;
    appliedMic.current = "";
    void applySpeaker(speaker.current, selectedSpeaker.current);
    const { url, token } = await invoke<{ url: string; token: string }>("engine_info");
    await waitForEngine(url, token);
    if (client.current !== current) return;
    if (!muted.current && (mode === "ptt" || selectedMic.current)) {
      appliedMic.current = selectedMic.current;
      await applyTransportMic(transport, selectedMic.current);
    }
    await current.connect({
      webrtcRequestParams: {
        endpoint: url + "/api/offer",
        headers: new Headers({ "x-engine-token": token }),
        requestData: { talkMode: mode },
      },
    });
  }

  async function fail(message: string) {
    await stop();
    dispatch({ type: "ENGINE_ERROR", message });
  }

  function toggleLive() {
    if (client.current) {
      if (!ready.current) return;
      void stop();
      return;
    }
    void goLive().catch((error) => fail(formatError(error)));
  }

  function toggleScreen() {
    setScreenEnabled(!screen.current);
  }

  function setScreenEnabled(enabled: boolean) {
    if (screen.current === enabled) return;
    screen.current = enabled;
    dispatch({ type: "SET_SCREEN", enabled });
    client.current?.sendClientMessage("screen", { on: enabled });
  }

  function micShouldBeActive(): boolean {
    if (muted.current) return false;
    if (sessionMode.current === "ptt") return holding.current;
    return true;
  }

  function syncMicGate() {
    const current = client.current;
    if (!current || !ready.current) return;
    const transport = transportRef.current;
    if (micShouldBeActive()) {
      const preferred = selectedMic.current;
      if (transport && appliedMic.current !== preferred) {
        appliedMic.current = preferred;
        void applyTransportMic(transport, preferred).finally(() => {
          if (client.current === current && ready.current && micShouldBeActive()) {
            current.enableMic(true);
          }
        });
        return;
      }
      current.enableMic(true);
      return;
    }
    current.enableMic(false);
    if (sessionMode.current === "ptt" && !muted.current) {
      const track = current.tracks().local.audio;
      if (!track || track.readyState !== "live") {
        if (transport) {
          appliedMic.current = selectedMic.current;
          void applyTransportMic(transport, selectedMic.current);
        }
      }
    }
  }

  function toggleMute() {
    const next = !muted.current;
    console.info("[SIVA] mute", next);
    muted.current = next;
    dispatch({ type: "SET_MUTED", muted: next });
    if (next) {
      setLevels((prev) => ({ ...prev, user: 0 }));
    }
    if (client.current && ready.current) {
      client.current.sendClientMessage("mute", { muted: next });
    }
    syncMicGate();
  }

  function startTalking() {
    const current = client.current;
    if (!current || !ready.current) return;
    if (sessionMode.current !== "ptt" || muted.current || holding.current) return;
    holding.current = true;
    dispatch({ type: "SET_PTT_HELD", held: true });
    current.sendClientMessage("ptt", { action: "start" });
    syncMicGate();
  }

  function stopTalking() {
    if (!holding.current) return;
    holding.current = false;
    dispatch({ type: "SET_PTT_HELD", held: false });
    syncMicGate();
    const current = client.current;
    if (current && ready.current && sessionMode.current === "ptt") {
      current.sendClientMessage("ptt", { action: "stop" });
    }
  }

  function selectMic(id: string) {
    if (selectedMic.current === id) return;
    selectedMic.current = id;
    setMicId(id);
    saveMic(id);
    if (client.current && ready.current && !muted.current) {
      appliedMic.current = id;
      client.current.updateMic(id);
    }
  }

  function selectSpeaker(id: string) {
    if (selectedSpeaker.current === id) return;
    selectedSpeaker.current = id;
    setSpeakerId(id);
    saveSpeaker(id);
    void applySpeaker(speaker.current, id);
  }

  function selectTalkMode(mode: TalkMode) {
    if (talkModeRef.current === mode) return;
    talkModeRef.current = mode;
    setTalkModeState(mode);
    saveTalkMode(mode);
  }

  function clearTranscript() {
    dispatch({ type: "CLEAR_TRANSCRIPT" });
    if (client.current && ready.current) {
      client.current.sendClientMessage("clear", {});
    }
  }

  const status = state.status;
  const audioLevel =
    status === "Speaking"
      ? levels.bot
      : status === "Hearing you"
        ? levels.user
        : status === "Listening"
          ? levels.user
          : 0;

  return {
    state,
    audioLevel,
    stop,
    toggleLive,
    toggleScreen,
    setScreenEnabled,
    toggleMute,
    clearTranscript,
    mics,
    micId,
    selectMic,
    speakers,
    speakerId,
    selectSpeaker,
    speakerSelectionSupported,
    refreshDevices,
    talkMode,
    selectTalkMode,
    pttHeld: state.pttHeld,
    startTalking,
    stopTalking,
  };
}
