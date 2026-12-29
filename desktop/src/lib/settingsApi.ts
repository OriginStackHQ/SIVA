import { invoke } from "@tauri-apps/api/core";
import { emit, listen, type UnlistenFn } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";
import type { ThemeId } from "../core/theme";
import { isTauriEnvironment } from "./tauriBridge";

export type SettingKey =
  | "LLM_BASE_URL"
  | "LLM_API_KEY"
  | "LLM_MODEL"
  | "SCREEN"
  | "SYSTEM_PROMPT"
  | "GNANI_API_KEY"
  | "STT_MODEL"
  | "STT_LANGUAGE"
  | "TTS_MODEL"
  | "TTS_VOICE"
  | "TTS_LANGUAGE";

export interface SettingsView {
  llm_base_url: string;
  llm_model: string;
  llm_key_set: boolean;
  gnani_key_set: boolean;
  screen: string;
  system_prompt: string;
  stt_model: string;
  stt_language: string;
  tts_model: string;
  tts_voice: string;
  tts_language: string;
  configured: boolean;
  env_path: string;
}

export interface GnaniTtsModel {
  id: string;
  default_voice: string;
  voices: string[];
}

export interface GnaniCatalog {
  stt_models: string[];
  stt_languages: { code: string; label: string }[];
  tts_models: GnaniTtsModel[];
  tts_languages: { code: string; label: string }[];
}

export interface TestLlmResult {
  ok: boolean;
  status: "connected" | "unreachable" | "unauthorized" | "error";
  message: string;
}

export interface TestTtsResult {
  ok: boolean;
  message: string;
  audio?: Blob;
}

export interface LlmModelsResult {
  ok: boolean;
  models: string[];
  message?: string;
}

const FALLBACK_LANGUAGES = [
  { code: "bn-IN", label: "Bengali" },
  { code: "en-IN", label: "English" },
  { code: "gu-IN", label: "Gujarati" },
  { code: "hi-IN", label: "Hindi" },
  { code: "kn-IN", label: "Kannada" },
  { code: "ml-IN", label: "Malayalam" },
  { code: "mr-IN", label: "Marathi" },
  { code: "pa-IN", label: "Punjabi" },
  { code: "ta-IN", label: "Tamil" },
  { code: "te-IN", label: "Telugu" },
];

const FALLBACK_V25_VOICES = [
  "Ambuja", "Asmita", "Bhavna", "Brinda", "Chitra", "Deepak", "Devika", "Dhruva", "Falak",
  "Girish", "Hemraj", "Ishaan", "Jalaj", "Jwala", "Kaveri", "Kavin", "Kirra", "Lavanya",
  "Lehara", "Mehuli", "Nalini", "Noopur", "Omkar", "Poorvi", "Pranav", "Reshma", "Riyaan",
  "Roopesh", "Saanvi", "Shlok", "Suhana", "Trisha", "Trupti", "Urmila", "Varuni", "Vedika",
  "Veera", "Vikrant", "Yashvi", "Yukti", "Zahira", "Zayan",
];

const FALLBACK_V30_VOICES = [
  "Anitasingh", "Arko", "Avinash", "Chetana", "Devansh", "Harshad", "Kalpana", "Lakshmi",
  "Lakshmidevi", "Mahendra", "Manjunath", "Neelam", "Nitin", "Prakash", "Priyasharm",
  "Rahulmehta", "Rajeev", "Rajni", "Rakesh", "Rekha", "Riyaa", "Santosh", "Shivani",
  "Shruthi", "Shubham", "Sneha", "Sohini", "Sunaina", "Swathi", "Tarika", "Vasudha",
  "Vikramdasu", "Vinod", "Yashraj",
];

export const FALLBACK_CATALOG: GnaniCatalog = {
  stt_models: ["prisma-v3.0"],
  stt_languages: FALLBACK_LANGUAGES,
  tts_models: [
    { id: "timbre-v3.0", default_voice: "Avinash", voices: FALLBACK_V30_VOICES },
    { id: "timbre-v2.5", default_voice: "Pranav", voices: FALLBACK_V25_VOICES },
  ],
  tts_languages: FALLBACK_LANGUAGES,
};

interface MockSettings {
  llm_base_url: string;
  llm_model: string;
  llm_key_set: boolean;
  gnani_key_set: boolean;
  screen: string;
  system_prompt: string;
  stt_model: string;
  stt_language: string;
  tts_model: string;
  tts_voice: string;
  tts_language: string;
}

const MOCK_KEY = "siva.mockSettings";
const MOCK_DEFAULTS: MockSettings = {
  llm_base_url: "http://localhost:4000",
  llm_model: "claude-local",
  llm_key_set: true,
  gnani_key_set: true,
  screen: "off",
  system_prompt: "",
  stt_model: "prisma-v3.0",
  stt_language: "multi",
  tts_model: "timbre-v3.0",
  tts_voice: "Avinash",
  tts_language: "auto",
};

function readMock(): MockSettings {
  try {
    const raw = window.localStorage.getItem(MOCK_KEY);
    if (raw) return { ...MOCK_DEFAULTS, ...JSON.parse(raw) };
  } catch {}
  return { ...MOCK_DEFAULTS };
}

function mockView(mock: MockSettings): SettingsView {
  return {
    ...mock,
    configured: mock.gnani_key_set && Boolean(mock.llm_base_url.trim()) && Boolean(mock.llm_model.trim()),
    env_path: ".env",
  };
}

function saveMock(mock: MockSettings): void {
  try {
    window.localStorage.setItem(MOCK_KEY, JSON.stringify(mock));
  } catch {}
}

export async function getSettings(): Promise<SettingsView> {
  if (isTauriEnvironment()) {
    return invoke<SettingsView>("get_settings");
  }
  return mockView(readMock());
}

export async function updateSetting(key: SettingKey, value: string): Promise<SettingsView> {
  if (isTauriEnvironment()) {
    return invoke<SettingsView>("update_setting", { key, value });
  }
  const mock = readMock();
  const trimmed = value.trim();
  switch (key) {
    case "LLM_BASE_URL":
      mock.llm_base_url = trimmed;
      break;
    case "LLM_MODEL":
      mock.llm_model = trimmed;
      break;
    case "LLM_API_KEY":
      mock.llm_key_set = trimmed.length > 0;
      break;
    case "GNANI_API_KEY":
      mock.gnani_key_set = trimmed.length > 0;
      break;
    case "SCREEN":
      mock.screen = trimmed === "on" ? "on" : "off";
      break;
    case "SYSTEM_PROMPT":
      mock.system_prompt = trimmed;
      break;
    case "STT_MODEL":
      mock.stt_model = trimmed || "prisma-v3.0";
      break;
    case "STT_LANGUAGE":
      mock.stt_language = trimmed || "multi";
      break;
    case "TTS_MODEL": {
      mock.tts_model = trimmed || "timbre-v3.0";
      const model = FALLBACK_CATALOG.tts_models.find((item) => item.id === mock.tts_model);
      mock.tts_voice = model?.default_voice ?? "Avinash";
      break;
    }
    case "TTS_VOICE":
      mock.tts_voice = trimmed;
      break;
    case "TTS_LANGUAGE":
      mock.tts_language = trimmed || "auto";
      break;
  }
  saveMock(mock);
  return mockView(mock);
}

export async function openSettingsWindow(): Promise<void> {
  if (isTauriEnvironment()) {
    try {
      await invoke("open_settings");
    } catch {}
    return;
  }
  window.open("/settings.html", "_blank", "width=900,height=660");
}

export async function closeSettingsWindow(): Promise<void> {
  if (isTauriEnvironment()) {
    try {
      await getCurrentWindow().close();
    } catch {}
    return;
  }
  window.close();
}

interface EngineInfo {
  url: string;
  token: string;
}

async function getEngineInfo(): Promise<EngineInfo | null> {
  if (!isTauriEnvironment()) return null;
  try {
    return await invoke<EngineInfo>("engine_info");
  } catch {
    return null;
  }
}

export async function getGnaniCatalog(): Promise<GnaniCatalog> {
  const info = await getEngineInfo();
  if (!info) return FALLBACK_CATALOG;
  try {
    const response = await fetch(info.url + "/api/gnani-catalog", {
      headers: { "x-engine-token": info.token },
    });
    if (!response.ok) return FALLBACK_CATALOG;
    const data = (await response.json()) as GnaniCatalog;
    if (!data.stt_models || !data.tts_models) return FALLBACK_CATALOG;
    return data;
  } catch {
    return FALLBACK_CATALOG;
  }
}

export async function testLlmConnection(): Promise<TestLlmResult> {
  const info = await getEngineInfo();
  if (!info) {
    return { ok: false, status: "unreachable", message: "Engine is not reachable." };
  }
  try {
    const response = await fetch(info.url + "/api/test-llm", {
      method: "POST",
      headers: { "x-engine-token": info.token },
    });
    if (!response.ok) {
      return { ok: false, status: "error", message: `Engine returned HTTP ${response.status}.` };
    }
    return (await response.json()) as TestLlmResult;
  } catch {
    return { ok: false, status: "unreachable", message: "Engine is not reachable." };
  }
}

export async function getLlmModels(): Promise<LlmModelsResult> {
  const info = await getEngineInfo();
  if (!info) {
    return { ok: false, models: [], message: "Engine is not reachable." };
  }
  try {
    const response = await fetch(info.url + "/api/llm-models", {
      headers: { "x-engine-token": info.token },
    });
    if (!response.ok) {
      return { ok: false, models: [], message: `Engine returned HTTP ${response.status}.` };
    }
    return (await response.json()) as LlmModelsResult;
  } catch {
    return { ok: false, models: [], message: "Engine is not reachable." };
  }
}

export async function testTtsVoice(): Promise<TestTtsResult> {
  const info = await getEngineInfo();
  if (!info) {
    return { ok: false, message: "Engine is not reachable." };
  }
  try {
    const response = await fetch(info.url + "/api/test-tts", {
      method: "POST",
      headers: { "x-engine-token": info.token },
    });
    if (!response.ok) {
      let message = `Voice test failed (HTTP ${response.status}).`;
      try {
        const data = await response.json();
        if (data?.error) message = String(data.error);
      } catch {}
      return { ok: false, message };
    }
    return { ok: true, message: "Playing test voice…", audio: await response.blob() };
  } catch {
    return { ok: false, message: "Engine is not reachable." };
  }
}

function bindEvent<T>(
  eventName: string,
  windowName: string,
  handler: (payload: T) => void
): () => void {
  const windowHandler = (event: Event) => {
    handler((event as CustomEvent<T>).detail);
  };
  window.addEventListener(windowName, windowHandler);
  let disposed = false;
  let unlisten: UnlistenFn | undefined;
  if (isTauriEnvironment()) {
    void listen<T>(eventName, (event) => handler(event.payload))
      .then((fn) => {
        if (disposed) fn();
        else unlisten = fn;
      })
      .catch(() => {});
  }
  return () => {
    disposed = true;
    window.removeEventListener(windowName, windowHandler);
    unlisten?.();
  };
}

function sendEvent<T>(eventName: string, windowName: string, payload?: T): void {
  if (isTauriEnvironment()) {
    void emit(eventName, payload).catch(() => {});
  }
  window.dispatchEvent(new CustomEvent(windowName, { detail: payload }));
}

export function emitSettingsChanged(view: SettingsView): void {
  sendEvent("siva-settings-changed", "siva:settings-changed", view);
}

export function listenSettingsChanged(handler: (view: SettingsView) => void): () => void {
  return bindEvent<SettingsView>("siva-settings-changed", "siva:settings-changed", handler);
}

export function emitThemeChanged(theme: ThemeId): void {
  sendEvent("siva-theme-changed", "siva:theme-changed", theme);
}

export function listenThemeChanged(handler: (theme: ThemeId) => void): () => void {
  return bindEvent<ThemeId>("siva-theme-changed", "siva:theme-changed", handler);
}

export function emitAudioChanged(): void {
  sendEvent("siva-audio-changed", "siva:audio-changed", null);
}

export function listenAudioChanged(handler: () => void): () => void {
  return bindEvent<null>("siva-audio-changed", "siva:audio-changed", handler);
}
