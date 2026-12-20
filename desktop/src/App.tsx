import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { getSpeechSettings, saveDeepgramKey } from "./engine";
import { useVoice, type Status } from "./useVoice";

const orb: Record<Status, string> = {
  Stopped: "bg-zinc-600",
  Starting: "bg-zinc-500 animate-pulse",
  Listening: "bg-blue-500",
  "Hearing you": "bg-red-500 animate-pulse",
  Thinking: "bg-indigo-500 animate-pulse",
  Speaking: "bg-purple-500 animate-pulse",
  Error: "bg-amber-500",
};

type Note = { text: string; error: boolean };

export default function App() {
  const { status, error, screenOn, toggleLive, toggleScreen } = useVoice();
  const toggle = useRef(toggleLive);
  toggle.current = toggleLive;

  const [showKey, setShowKey] = useState(false);
  const [keyInput, setKeyInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [keySet, setKeySet] = useState<boolean | null>(null);
  const [keyHint, setKeyHint] = useState("");
  const [note, setNote] = useState<Note | null>(null);

  useEffect(() => {
    const unlisten = listen("toggle-live", () => toggle.current());
    return () => void unlisten.then((off) => off());
  }, []);

  useEffect(() => {
    getSpeechSettings()
      .then((s) => {
        setKeySet(s.deepgram_key_set);
        setKeyHint(s.deepgram_key_hint);
      })
      .catch(() => {});
  }, []);

  function live() {
    if (keySet === false) {
      setShowKey(true);
      setNote({ text: "Add your Deepgram API key first", error: true });
      return;
    }
    toggleLive();
  }

  function toggleKey() {
    if (showKey) {
      setShowKey(false);
      setKeyInput("");
      setNote(null);
      return;
    }
    setShowKey(true);
    setNote(null);
    getSpeechSettings()
      .then((s) => {
        setKeySet(s.deepgram_key_set);
        setKeyHint(s.deepgram_key_hint);
      })
      .catch((e) => setNote({ text: e?.message ?? String(e), error: true }));
  }

  async function saveKey(e: FormEvent) {
    e.preventDefault();
    const key = keyInput.trim();
    if (!key) {
      setNote({ text: "Paste your Deepgram API key", error: true });
      return;
    }
    setSaving(true);
    setNote(null);
    try {
      const s = await saveDeepgramKey(key);
      setKeySet(s.deepgram_key_set);
      setKeyHint(s.deepgram_key_hint);
      setKeyInput("");
      setNote({
        text: `Key saved${s.deepgram_key_hint ? ` (…${s.deepgram_key_hint})` : ""}`,
        error: false,
      });
    } catch (err) {
      setNote({ text: err instanceof Error ? err.message : String(err), error: true });
    } finally {
      setSaving(false);
    }
  }

  const button = "rounded-full px-2 py-1 text-xs text-white cursor-pointer";
  const line = note ? (note.error ? "text-amber-400" : "text-emerald-400") : error ? "text-amber-400" : "";
  const statusText = note ? note.text : error ? `${status}: ${error}` : status;
  const placeholder = keySet
    ? `Key saved${keyHint ? ` (…${keyHint})` : ""}, paste a new one`
    : "Deepgram API key";

  return (
    <main data-tauri-drag-region className="flex h-screen items-center gap-2 bg-zinc-900 px-3 text-zinc-400">
      <div className={`size-8 shrink-0 rounded-full ${orb[status]}`} />
      <div className="min-w-0 flex-1">
        {showKey ? (
          <form className="flex gap-1" onSubmit={saveKey}>
            <input
              autoFocus
              type="password"
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder={placeholder}
              autoComplete="off"
              spellCheck={false}
              className="min-w-0 flex-1 rounded-full bg-zinc-800 px-3 py-1 text-xs text-zinc-100 outline-none placeholder:text-zinc-500"
            />
            <button type="submit" disabled={saving} className={`${button} bg-blue-600 disabled:opacity-50`}>
              {saving ? "Saving" : "Save"}
            </button>
            <button type="button" className={`${button} bg-zinc-700`} onClick={toggleKey}>
              Close
            </button>
          </form>
        ) : (
          <div className="flex gap-1">
            <button className={`${button} bg-blue-600`} onClick={live}>
              {status === "Stopped" || status === "Error" ? "Live" : "Stop"}
            </button>
            <button className={`${button} bg-zinc-700`} onClick={toggleScreen}>
              {screenOn ? "Screen on" : "Screen off"}
            </button>
            <button className={`${button} bg-zinc-700`} onClick={toggleKey} title="Deepgram API key">
              Key
            </button>
            <button className={`${button} bg-zinc-700`} onClick={() => invoke("quit")}>
              Quit
            </button>
          </div>
        )}
        <p data-tauri-drag-region className={`truncate pt-1 text-[11px] ${line}`} title={statusText}>
          {statusText}
        </p>
      </div>
    </main>
  );
}
