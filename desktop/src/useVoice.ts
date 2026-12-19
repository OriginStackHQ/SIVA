import { PipecatClient } from "@pipecat-ai/client-js";
import { SmallWebRTCTransport, WavMediaManager } from "@pipecat-ai/small-webrtc-transport";
import { invoke } from "@tauri-apps/api/core";
import { useRef, useState } from "react";
import { waitForEngine } from "./engine";

export type Status = "Stopped" | "Starting" | "Listening" | "Hearing you" | "Thinking" | "Speaking" | "Error";

export function useVoice() {
  const [status, setStatus] = useState<Status>("Stopped");
  const [error, setError] = useState("");
  const [screenOn, setScreenOn] = useState(true);
  const client = useRef<PipecatClient | undefined>(undefined);
  const screen = useRef(true);
  const speaker = useRef(new Audio());

  // Stop releases the microphone and ends the engine session.
  async function stop() {
    const old = client.current;
    client.current = undefined;
    speaker.current.srcObject = null;
    setStatus("Stopped");
    await old?.disconnect();
  }

  async function goLive() {
    setError("");
    setStatus("Starting");
    const current = new PipecatClient({
      // The default media manager downloads code from a CDN; WavMediaManager is local.
      transport: new SmallWebRTCTransport({ mediaManager: new WavMediaManager() }),
      enableMic: true,
      enableCam: false,
      callbacks: {
        onBotReady: () => {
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

  return { status, error, screenOn, toggleLive, toggleScreen };
}
