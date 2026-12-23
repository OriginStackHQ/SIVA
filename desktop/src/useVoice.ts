import { PipecatClient } from "@pipecat-ai/client-js";
import { SmallWebRTCTransport, WavMediaManager } from "@pipecat-ai/small-webrtc-transport";
import { invoke } from "@tauri-apps/api/core";
import { useRef, useState } from "react";
import { waitForEngine } from "./engine";

export type Status = "Stopped" | "Starting" | "Listening" | "Hearing you" | "Thinking" | "Speaking" | "Error";

export type Caption = { text: string; final: boolean; language: string };

export type Transcript = Caption & { id: number; role: "user" | "assistant" };

function captionFrom(data: any): Caption {
  return {
    text: typeof data?.text === "string" ? data.text : "",
    final: Boolean(data?.final),
    language: typeof data?.language === "string" ? data.language : "",
  };
}

export function useVoice() {
  const [status, setStatus] = useState<Status>("Stopped");
  const [error, setError] = useState("");
  const [screenOn, setScreenOn] = useState(false);
  const [muted, setMuted] = useState(false);
  const [transcripts, setTranscripts] = useState<Transcript[]>([]);
  const nextId = useRef(1);
  const client = useRef<PipecatClient | undefined>(undefined);
  const ready = useRef(false);
  const screen = useRef(false);
  const mutedRef = useRef(false);
  const speaker = useRef(new Audio());

  function clearTranscripts() {
    nextId.current = 1;
    setTranscripts([]);
  }

  // Stop releases the microphone and ends the engine session.
  async function stop() {
    const old = client.current;
    client.current = undefined;
    ready.current = false;
    speaker.current.srcObject = null;
    clearTranscripts();
    setStatus("Stopped");
    try {
      await old?.disconnect();
    } catch {}
  }

  async function goLive() {
    setError("");
    setStatus("Starting");
    clearTranscripts();
    const current = new PipecatClient({
      // The default media manager downloads code from a CDN; WavMediaManager is local.
      transport: new SmallWebRTCTransport({ mediaManager: new WavMediaManager() }),
      enableMic: !mutedRef.current,
      enableCam: false,
      callbacks: {
        onBotReady: () => {
          if (client.current !== current) return;
          ready.current = true;
          current.sendClientMessage("screen", { on: screen.current });
          setStatus("Listening");
        },
        onTrackStarted: (track, participant) => {
          if (track.kind !== "audio" || participant?.local) return;
          speaker.current.autoplay = true;
          speaker.current.srcObject = new MediaStream([track]);
        },
        onBotStartedSpeaking: () => setStatus("Speaking"),
        onBotStoppedSpeaking: () => setStatus("Listening"),
        onUserStartedSpeaking: () => setStatus("Hearing you"),
        onUserStoppedSpeaking: () => setStatus("Thinking"),
        onError: (message) => setError(JSON.stringify(message.data)),
        onServerMessage: (data) => {
          if (data?.type !== "transcript") return;
          const caption = captionFrom(data);
          if (data.role === "user") {
            setTranscripts((prev) => {
              const last = prev[prev.length - 1];
              const open = last?.role === "user" && !last.final;
              if (open) {
                const next = { ...last, ...caption };
                return caption.final && !caption.text ? prev.slice(0, -1) : [...prev.slice(0, -1), next];
              }
              if (!caption.text) return prev;
              return [...prev, { ...caption, role: "user", id: nextId.current++ }];
            });
          } else if (data.role === "assistant") {
            setTranscripts((prev) => {
              const last = prev[prev.length - 1];
              const open = last?.role === "assistant" && !last.final;
              if (!caption.final && !caption.text) {
                // A reply started: close an interrupted partial so the new reply appends.
                return open ? [...prev.slice(0, -1), { ...last, final: true }] : prev;
              }
              if (open) {
                return caption.final && !caption.text
                  ? prev.slice(0, -1)
                  : [...prev.slice(0, -1), { ...last, ...caption }];
              }
              if (!caption.text) return prev;
              return [...prev, { ...caption, role: "assistant", id: nextId.current++ }];
            });
            if (caption.final && !caption.text) setStatus((s) => (s === "Thinking" ? "Listening" : s));
          }
        },
        onDisconnected: () => { if (client.current === current) void stop(); },
      },
    });
    client.current = current; // set before any await, so a second click means Stop
    const { url, token } = await invoke<{ url: string; token: string }>("engine_info");
    await waitForEngine(url, token);
    if (client.current !== current) return;
    await current.connect({
      webrtcRequestParams: {
        endpoint: url + "/api/offer",
        headers: new Headers({ "x-engine-token": token }),
      },
    });
  }

  function toggleLive() {
    if (client.current) {
      if (!ready.current) return;
      void stop();
      return;
    }
    goLive().catch(async (e) => {
      await stop();
      setError(e?.message ?? String(e));
      setStatus("Error");
    });
  }

  function toggleScreen() {
    screen.current = !screen.current;
    setScreenOn(screen.current);
    client.current?.sendClientMessage("screen", { on: screen.current });
  }

  function toggleMute() {
    const next = !mutedRef.current;
    mutedRef.current = next;
    setMuted(next);
    client.current?.enableMic(!next);
  }

  return {
    status,
    error,
    screenOn,
    muted,
    transcripts,
    toggleLive,
    toggleScreen,
    toggleMute,
  };
}
