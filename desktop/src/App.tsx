import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { useEffect, useRef } from "react";
import { useVoice, type Status, type Transcript } from "./useVoice";

const orb: Record<Status, string> = {
  Stopped: "bg-zinc-600",
  Starting: "bg-zinc-500 animate-pulse",
  Listening: "bg-blue-500",
  "Hearing you": "bg-red-500 animate-pulse",
  Thinking: "bg-indigo-500 animate-pulse",
  Speaking: "bg-purple-500 animate-pulse",
  Error: "bg-amber-500",
};

function CaptionLine({ entry }: { entry: Transcript }) {
  if (!entry.text) return null;
  return (
    <p className={`whitespace-pre-wrap break-words ${entry.final ? "text-zinc-200" : "text-zinc-400 italic"}`}>
      <span className="mr-1 font-semibold text-zinc-400">
        {entry.role === "user" ? "You" : "SIVA"}
        {entry.language ? ` (${entry.language.toUpperCase()})` : ""}:
      </span>
      {entry.text}
    </p>
  );
}

export default function App() {
  const { status, error, screenOn, muted, transcripts, toggleLive, toggleScreen, toggleMute } = useVoice();
  const toggle = useRef(toggleLive);
  toggle.current = toggleLive;
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const unlisten = listen("toggle-live", () => toggle.current());
    return () => void unlisten.then((off) => off());
  }, []);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [transcripts]);

  const button = "rounded-full px-2 py-1 text-xs text-white cursor-pointer";
  const statusText = error ? `${status}: ${error}` : muted ? "Muted" : status;
  const empty = transcripts.length === 0;

  return (
    <main data-tauri-drag-region="deep" className="flex h-screen flex-col gap-2 bg-zinc-900 px-3 py-2 text-zinc-400">
      <div className="flex shrink-0 items-center gap-2">
        <div className={`size-8 shrink-0 rounded-full ${orb[status]}`} />
        <div className="min-w-0 flex-1">
          <div className="flex gap-1">
            <button
              className={`${button} bg-blue-600 disabled:cursor-not-allowed disabled:opacity-50`}
              onClick={toggleLive}
              disabled={status === "Starting"}
            >
              {status === "Starting" ? "Starting" : status === "Stopped" || status === "Error" ? "Live" : "Stop"}
            </button>
            <button className={`${button} bg-zinc-700`} onClick={toggleScreen}>
              {screenOn ? "Screen on" : "Screen off"}
            </button>
            <button
              className={`${button} ${muted ? "bg-amber-600" : "bg-zinc-700"}`}
              onClick={toggleMute}
              title="Mute microphone"
            >
              {muted ? "Unmute" : "Mute"}
            </button>
            <button className={`${button} bg-zinc-700`} onClick={() => invoke("quit")}>
              Quit
            </button>
          </div>
          <p className={`truncate pt-1 text-[11px] ${error ? "text-amber-400" : ""}`} title={statusText}>
            {statusText}
          </p>
        </div>
      </div>
      <section className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto rounded-lg bg-zinc-950 p-2 text-xs">
        {empty && <p className="text-zinc-600">Live transcripts appear here.</p>}
        {transcripts.map((entry) => (
          <CaptionLine key={entry.id} entry={entry} />
        ))}
        <div ref={bottom} />
      </section>
    </main>
  );
}
