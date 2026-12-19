import { invoke } from "@tauri-apps/api/core";

export type EngineInfo = { url: string; token: string };
export type SpeechSettings = { deepgram_key_set: boolean; deepgram_key_hint: string };

export async function waitForEngine(url: string, token: string) {
  for (let i = 0; i < 120; i++) {
    try {
      const r = await fetch(url + "/health", { headers: { "x-engine-token": token } });
      if (r.ok) return;
    } catch { /* not up yet */ }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error("Engine did not start. See engine.log");
}

async function errorMessage(r: Response) {
  const body = await r.json().catch(() => null);
  return body?.error ?? `Request failed (${r.status})`;
}

async function readyEngine() {
  const info = await invoke<EngineInfo>("engine_info");
  await waitForEngine(info.url, info.token);
  return info;
}

export async function getSpeechSettings(): Promise<SpeechSettings> {
  const { url, token } = await readyEngine();
  const r = await fetch(url + "/api/settings", { headers: { "x-engine-token": token } });
  if (!r.ok) throw new Error(await errorMessage(r));
  return r.json();
}

export async function saveDeepgramKey(key: string): Promise<SpeechSettings> {
  const { url, token } = await readyEngine();
  const r = await fetch(url + "/api/settings", {
    method: "POST",
    headers: { "x-engine-token": token, "Content-Type": "application/json" },
    body: JSON.stringify({ deepgram_api_key: key }),
  });
  if (!r.ok) throw new Error(await errorMessage(r));
  return r.json();
}
