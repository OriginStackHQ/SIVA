import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  AlertCircle,
  AudioLines,
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  Info,
  Loader2,
  PlugZap,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Volume2,
  X,
} from "lucide-react";
import { MicFilled } from "./components/FilledIcons";
import { SivaIcon } from "./components/SivaIcon";
import {
  applyTheme,
  readSavedTheme,
  saveTheme,
  THEME_OPTIONS,
  watchSystemTheme,
  type ThemeId,
} from "./core/theme";
import {
  FALLBACK_CATALOG,
  closeSettingsWindow,
  emitAudioChanged,
  emitSettingsChanged,
  emitThemeChanged,
  getGnaniCatalog,
  getLlmModels,
  getSettings,
  testLlmConnection,
  testTtsVoice,
  updateSetting,
  type GnaniCatalog,
  type SettingKey,
  type SettingsView,
  type TestLlmResult,
} from "./lib/settingsApi";
import { isTauriEnvironment, startWindowDrag } from "./lib/tauriBridge";
import { useVoice } from "./useVoice";

type SectionId = "general" | "audio" | "ai" | "speech" | "about";
type SaveState = "idle" | "saving" | "saved" | "error";
type TestState =
  | { phase: "idle" }
  | { phase: "testing" }
  | { phase: "done"; result: TestLlmResult };
type TtsTestState =
  | { phase: "idle" }
  | { phase: "testing" }
  | { phase: "done"; ok: boolean; message: string };
type LlmModelsState =
  | { phase: "idle" }
  | { phase: "loading" }
  | { phase: "done"; ok: boolean; message: string };

const SECTIONS: { id: SectionId; label: string }[] = [
  { id: "general", label: "General" },
  { id: "audio", label: "Audio" },
  { id: "ai", label: "AI & LLM" },
  { id: "speech", label: "Speech" },
  { id: "about", label: "About" },
];

const INPUT_CLASS =
  "w-full h-9 rounded-lg bg-btn-neutral hover:bg-btn-hover px-3 text-[12.5px] text-ink-strong placeholder:text-ink-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-2";

const SELECT_CLASS =
  "w-full h-9 appearance-none rounded-lg bg-btn-neutral hover:bg-btn-hover pl-3 pr-9 text-[12.5px] text-ink-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed";

function SectionHeading({ title, description }: { title: string; description: string }) {
  return (
    <div className="mb-4">
      <h2 className="text-[15px] font-semibold text-ink-strong">{title}</h2>
      <p className="mt-0.5 text-[12px] leading-snug text-ink-2">{description}</p>
    </div>
  );
}

function Card({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-xl border border-line/8 bg-[var(--glass-3)] p-4 flex flex-col gap-3">
      {children}
    </div>
  );
}

function FieldLabel({
  htmlFor,
  children,
  aside,
}: {
  htmlFor?: string;
  children: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <label
        htmlFor={htmlFor}
        className="text-[11.5px] font-medium tracking-[0.02em] text-ink-2 select-none"
      >
        {children}
      </label>
      {aside}
    </div>
  );
}

function SelectShell({
  children,
  disabled,
}: {
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <div className="relative">
      {children}
      <ChevronDown
        className={`pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 ${
          disabled ? "text-ink-4" : "text-ink-3"
        }`}
        aria-hidden="true"
      />
    </div>
  );
}

function KeyStatus({ isSet }: { isSet: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1 text-[10.5px] font-medium ${
        isSet ? "text-accent-2" : "text-signal"
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${isSet ? "bg-accent-2" : "bg-signal"}`}
        aria-hidden="true"
      />
      {isSet ? "Set" : "Missing"}
    </span>
  );
}

function SecretInput({
  id,
  value,
  onChange,
  onBlur,
  onKeyDown,
  placeholder,
  show,
  onToggleShow,
}: {
  id: string;
  value: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onBlur: () => void;
  onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
  placeholder: string;
  show: boolean;
  onToggleShow: () => void;
}) {
  return (
    <div className="relative flex-1 min-w-0">
      <input
        id={id}
        type={show ? "text" : "password"}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        className={`${INPUT_CLASS} pr-9`}
      />
      {value.length > 0 && (
        <button
          type="button"
          onMouseDown={(event) => event.preventDefault()}
          onClick={onToggleShow}
          aria-label={show ? "Hide API key" : "Show API key"}
          aria-pressed={show}
          title={show ? "Hide API key" : "Show API key"}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-md inline-flex items-center justify-center text-ink-3 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-2 cursor-pointer"
        >
          {show ? (
            <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
          )}
        </button>
      )}
    </div>
  );
}

function SaveBadge({ state, error }: { state: SaveState; error: string | null }) {
  if (state === "saving") {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-ink-2">
        <Loader2 className="w-3 h-3 animate-siva-spin" aria-hidden="true" />
        Saving…
      </span>
    );
  }
  if (state === "saved") {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-accent-2">
        <Check className="w-3 h-3" aria-hidden="true" />
        Saved
      </span>
    );
  }
  if (state === "error") {
    return (
      <span
        className="inline-flex items-center gap-1.5 text-[11px] font-medium text-danger-text max-w-[220px] truncate"
        title={error ?? "Couldn't save"}
      >
        <AlertCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
        Couldn&apos;t save
      </span>
    );
  }
  return null;
}

export default function SettingsWindow() {
  const {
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
  } = useVoice();
  const isTauri = isTauriEnvironment();
  const isMac =
    typeof navigator !== "undefined" && /mac/i.test(navigator.platform || navigator.userAgent);
  const shortcutLabel = isMac ? "Cmd+Shift+Space" : "Ctrl+Shift+Space";

  const [section, setSection] = useState<SectionId>("general");
  const [theme, setTheme] = useState<ThemeId>(readSavedTheme);
  const [settings, setSettings] = useState<SettingsView | null>(null);
  const [catalog, setCatalog] = useState<GnaniCatalog>(FALLBACK_CATALOG);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [showLlmKey, setShowLlmKey] = useState(false);
  const [showGnaniKey, setShowGnaniKey] = useState(false);
  const [testState, setTestState] = useState<TestState>({ phase: "idle" });
  const [ttsTest, setTtsTest] = useState<TtsTestState>({ phase: "idle" });
  const [llmModels, setLlmModels] = useState<string[]>([]);
  const [llmModelsState, setLlmModelsState] = useState<LlmModelsState>({ phase: "idle" });
  const [draft, setDraft] = useState({
    llm_base_url: "",
    llm_model: "",
    system_prompt: "",
    llm_key: "",
    gnani_key: "",
  });
  const savedTimer = useRef<number | null>(null);

  useEffect(() => {
    const sync = () => {
      applyTheme(theme);
      saveTheme(theme);
    };
    sync();
    if (theme !== "system") return;
    return watchSystemTheme(sync);
  }, [theme]);

  const loadLlmModels = async () => {
    setLlmModelsState({ phase: "loading" });
    const result = await getLlmModels();
    if (result.ok) {
      setLlmModels(result.models);
      setLlmModelsState({
        phase: "done",
        ok: true,
        message:
          result.models.length > 0
            ? `${result.models.length} model${result.models.length === 1 ? "" : "s"} available — pick one or type a custom model.`
            : "No models returned — type a model name.",
      });
    } else {
      setLlmModels([]);
      setLlmModelsState({
        phase: "done",
        ok: false,
        message: result.message ?? "Couldn't load models.",
      });
    }
  };

  useEffect(() => {
    let active = true;
    void getSettings()
      .then((view) => {
        if (!active) return;
        setSettings(view);
        setDraft({
          llm_base_url: view.llm_base_url,
          llm_model: view.llm_model,
          system_prompt: view.system_prompt,
          llm_key: "",
          gnani_key: "",
        });
        if (!view.configured) {
          if (!view.gnani_key_set) setSection("speech");
          else if (!view.llm_base_url.trim() || !view.llm_model.trim()) setSection("ai");
        }
        void loadLlmModels();
      })
      .catch((error) => {
        if (active) setLoadError(error instanceof Error ? error.message : String(error));
      });
    void getGnaniCatalog().then((next) => {
      if (active) setCatalog(next);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (savedTimer.current) window.clearTimeout(savedTimer.current);
    };
  }, []);

  const claimSaved = () => {
    setSaveState("saved");
    setSaveError(null);
    if (savedTimer.current) window.clearTimeout(savedTimer.current);
    savedTimer.current = window.setTimeout(() => {
      setSaveState((current) => (current === "saved" ? "idle" : current));
    }, 2200);
  };

  const saveKey = async (key: SettingKey, value: string): Promise<SettingsView | null> => {
    setSaveState("saving");
    setSaveError(null);
    try {
      const view = await updateSetting(key, value);
      setSettings(view);
      emitSettingsChanged(view);
      claimSaved();
      return view;
    } catch (error) {
      setSaveState("error");
      setSaveError(error instanceof Error ? error.message : String(error));
      return null;
    }
  };

  const commitText = async (
    key: "LLM_BASE_URL" | "LLM_MODEL" | "SYSTEM_PROMPT",
    draftKey: "llm_base_url" | "llm_model" | "system_prompt"
  ) => {
    if (!settings) return null;
    const raw = draft[draftKey];
    const value = key === "SYSTEM_PROMPT" ? raw : raw.trim();
    const current = settings[draftKey];
    if (value === current) {
      setFieldError(null);
      return settings;
    }
    if (key === "LLM_BASE_URL" && value && !/^https?:\/\//i.test(value)) {
      setFieldError("Base URL must start with http:// or https://");
      return null;
    }
    setFieldError(null);
    const view = await saveKey(key, value);
    if (view) {
      const savedValue =
        key === "LLM_BASE_URL"
          ? view.llm_base_url
          : key === "LLM_MODEL"
            ? view.llm_model
            : view.system_prompt;
      setDraft((prev) => ({ ...prev, [draftKey]: savedValue }));
    }
    return view;
  };

  const commitSecret = async (
    key: "LLM_API_KEY" | "GNANI_API_KEY",
    draftKey: "llm_key" | "gnani_key"
  ) => {
    const value = draft[draftKey].trim();
    if (!value) return;
    const view = await saveKey(key, value);
    if (view) {
      setDraft((prev) => ({ ...prev, [draftKey]: "" }));
      if (draftKey === "llm_key") setShowLlmKey(false);
      else setShowGnaniKey(false);
    }
  };

  const clearSecret = async (
    key: "LLM_API_KEY" | "GNANI_API_KEY",
    draftKey: "llm_key" | "gnani_key"
  ) => {
    const view = await saveKey(key, "");
    if (view) {
      setDraft((prev) => ({ ...prev, [draftKey]: "" }));
      if (draftKey === "llm_key") setShowLlmKey(false);
      else setShowGnaniKey(false);
    }
  };

  const changeTtsModel = async (modelId: string) => {
    const view = await saveKey("TTS_MODEL", modelId);
    const model = catalog.tts_models.find((item) => item.id === modelId);
    const currentVoice = view?.tts_voice ?? settings?.tts_voice ?? "";
    if (model && !model.voices.includes(currentVoice)) {
      await saveKey("TTS_VOICE", model.default_voice);
    }
  };

  const handleTheme = (next: ThemeId) => {
    setTheme(next);
    saveTheme(next);
    applyTheme(next);
    emitThemeChanged(next);
    claimSaved();
  };

  const handleRefreshDevices = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await refreshDevices(true);
    } finally {
      setRefreshing(false);
    }
  };

  const handleTestLlm = async () => {
    if (testState.phase === "testing") return;
    const urlView = await commitText("LLM_BASE_URL", "llm_base_url");
    if (!urlView) return;
    await commitText("LLM_MODEL", "llm_model");
    setTestState({ phase: "testing" });
    const result = await testLlmConnection();
    setTestState({ phase: "done", result });
    if (result.ok) void loadLlmModels();
  };

  const handleTestTts = async () => {
    if (ttsTest.phase === "testing") return;
    setTtsTest({ phase: "testing" });
    const result = await testTtsVoice();
    if (result.ok && result.audio) {
      const url = URL.createObjectURL(result.audio);
      const audio = new Audio(url);
      audio.onended = () => URL.revokeObjectURL(url);
      audio.onerror = () => URL.revokeObjectURL(url);
      void audio.play().catch(() => {});
      setTtsTest({ phase: "done", ok: true, message: "Playing test voice…" });
    } else {
      setTtsTest({ phase: "done", ok: false, message: result.message });
    }
  };

  const handleHeaderMouseDown = (event: React.MouseEvent<HTMLElement>) => {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest("button, a, input, select, textarea, .no-drag")) return;
    void startWindowDrag();
  };

  if (!settings) {
    return (
      <div
        className={
          isTauri
            ? "w-screen h-screen"
            : "min-h-screen w-full bg-canvas flex items-center justify-center p-4"
        }
      >
        <main
          className={`flex flex-col overflow-hidden gemini-glass border border-line/14 ${
            isTauri ? "w-screen h-screen rounded-2xl" : "w-full max-w-[860px] h-[620px] rounded-[22px]"
          }`}
        >
          <div className="flex-1 flex flex-col items-center justify-center gap-2 text-ink-2">
            {loadError ? (
              <>
                <AlertCircle className="w-5 h-5 text-danger" aria-hidden="true" />
                <p className="text-[12.5px]">Couldn&apos;t load settings.</p>
                <p className="text-[11px] text-ink-3 max-w-[320px] text-center">{loadError}</p>
              </>
            ) : (
              <>
                <Loader2 className="w-5 h-5 animate-siva-spin" aria-hidden="true" />
                <p className="text-[12.5px]">Loading settings…</p>
              </>
            )}
          </div>
        </main>
      </div>
    );
  }

  const missingAi = !settings.llm_base_url.trim() || !settings.llm_model.trim();
  const missingSpeech = !settings.gnani_key_set;
  const ttsModel = catalog.tts_models.find((item) => item.id === settings.tts_model);
  const ttsVoices =
    ttsModel?.voices ??
    catalog.tts_models.find((item) => item.id === "timbre-v3.0")?.voices ??
    [];
  const micOptionsValid = mics.some((mic) => mic.deviceId === micId);
  const selectedMicValue = micId && !micOptionsValid ? "__unavailable__" : micId;
  const speakerOptionsValid = speakers.some((device) => device.deviceId === speakerId);
  const selectedSpeakerValue = !speakerSelectionSupported
    ? ""
    : speakerId && !speakerOptionsValid
      ? "__unavailable__"
      : speakerId;
  const sttLanguageValues = catalog.stt_languages.map((item) => item.code);
  const ttsLanguageValues = catalog.tts_languages.map((item) => item.code);

  return (
    <div
      className={
        isTauri
          ? "w-screen h-screen"
          : "min-h-screen w-full bg-canvas flex items-center justify-center p-4"
      }
    >
      <main
        aria-label="SIVA settings"
        className={`flex flex-col overflow-hidden gemini-glass border border-line/14 ${
          isTauri ? "w-screen h-screen rounded-2xl" : "w-full max-w-[860px] h-[620px] rounded-[22px]"
        }`}
      >
        <header
          onMouseDown={handleHeaderMouseDown}
          className="flex items-center justify-between gap-3 h-12 px-4 shrink-0 border-b border-line/8"
        >
          <div className="flex items-center gap-2.5 min-w-0 select-none">
            <SivaIcon size="sm" />
            <h1 className="font-display text-[13px] font-bold tracking-[0.14em] gemini-text-gradient whitespace-nowrap">
              Settings
            </h1>
          </div>
          <div className="flex items-center gap-2.5 shrink-0 no-drag">
            <SaveBadge state={saveState} error={saveError} />
            <button
              type="button"
              onClick={() => void closeSettingsWindow()}
              aria-label="Close settings"
              title="Close"
              className="w-7 h-7 rounded-lg inline-flex items-center justify-center bg-btn-neutral hover:bg-danger text-ink hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="flex flex-1 min-h-0">
          <aside className="w-[190px] shrink-0 border-r border-line/8 bg-[var(--glass-3)] flex flex-col">
            <nav className="flex-1 p-2.5 flex flex-col gap-1" aria-label="Settings sections">
              {SECTIONS.map((item) => {
                const active = section === item.id;
                const missing =
                  (item.id === "ai" && missingAi) || (item.id === "speech" && missingSpeech);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSection(item.id)}
                    aria-current={active ? "page" : undefined}
                    className={`h-9 px-2.5 rounded-lg inline-flex items-center gap-2 text-[12.5px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-2 cursor-pointer ${
                      active
                        ? "bg-accent-1 text-white"
                        : "text-ink-2 hover:bg-btn-hover hover:text-ink"
                    }`}
                  >
                    <span className="w-4 h-4 inline-flex items-center justify-center shrink-0">
                      {item.id === "general" && <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />}
                      {item.id === "audio" && <MicFilled className="w-4 h-4" />}
                      {item.id === "ai" && <Sparkles className="w-4 h-4" aria-hidden="true" />}
                      {item.id === "speech" && <AudioLines className="w-4 h-4" aria-hidden="true" />}
                      {item.id === "about" && <Info className="w-4 h-4" aria-hidden="true" />}
                    </span>
                    <span>{item.label}</span>
                    {missing && (
                      <span
                        className={`ml-auto w-1.5 h-1.5 rounded-full ${
                          active ? "bg-white" : "bg-signal"
                        }`}
                        aria-label="Needs setup"
                      />
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="px-3 py-3 border-t border-line/8">
              <div
                className={`flex items-center gap-1.5 text-[11px] font-medium ${
                  settings.configured ? "text-accent-2" : "text-signal"
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    settings.configured ? "bg-accent-2" : "bg-signal"
                  }`}
                  aria-hidden="true"
                />
                {settings.configured ? "Setup complete" : "Setup incomplete"}
              </div>
            </div>
          </aside>

          <section className="flex-1 min-w-0 overflow-y-auto transcript-scroll px-6 py-5">
            {section === "general" && (
              <div>
                <SectionHeading
                  title="General"
                  description="Appearance and app behavior. Changes apply immediately."
                />
                <div className="flex flex-col gap-3">
                  <Card>
                    <FieldLabel>Theme</FieldLabel>
                    <div className="grid grid-cols-3 gap-1.5">
                      {THEME_OPTIONS.map((option) => {
                        const active = theme === option.id;
                        return (
                          <button
                            key={option.id}
                            type="button"
                            onClick={() => handleTheme(option.id)}
                            aria-pressed={active}
                            className={`h-8 rounded-lg text-[12px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-2 cursor-pointer ${
                              active
                                ? "bg-accent-1 text-white"
                                : "bg-btn-neutral hover:bg-btn-hover text-ink-2 hover:text-ink"
                            }`}
                          >
                            {option.label}
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-[10.5px] leading-snug text-ink-2">
                      System follows your OS light or dark appearance.
                    </p>
                  </Card>

                  <Card>
                    <FieldLabel
                      aside={
                        <span className="font-mono text-[11px] text-ink px-2 py-0.5 rounded-md bg-btn-neutral">
                          {shortcutLabel}
                        </span>
                      }
                    >
                      Global shortcut
                    </FieldLabel>
                    <p className="text-[11px] leading-relaxed text-ink-2">
                      Hold in Hold to talk mode to speak. In Hands-free mode press once to start
                      or stop Live. Settings can also be opened from the tray menu.
                    </p>
                  </Card>
                </div>
              </div>
            )}

            {section === "audio" && (
              <div>
                <SectionHeading
                  title="Audio"
                  description="Choose your microphone, speaker and talk mode. These apply to the main bar right away."
                />
                <div className="flex flex-col gap-3">
                  <Card>
                    <FieldLabel htmlFor="sw-mic-select">
                      Microphone
                      <button
                        type="button"
                        onClick={() => void handleRefreshDevices()}
                        disabled={refreshing}
                        aria-label="Refresh audio devices"
                        title="Refresh audio devices"
                        className="ml-2 inline-flex align-middle w-6 h-6 rounded-md items-center justify-center bg-btn-neutral hover:bg-btn-hover text-ink hover:text-ink-strong disabled:opacity-50 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-2 cursor-pointer disabled:cursor-wait"
                      >
                        <RefreshCw
                          className={`w-3 h-3 ${refreshing ? "animate-siva-spin" : ""}`}
                          aria-hidden="true"
                        />
                      </button>
                    </FieldLabel>
                    <SelectShell>
                      <select
                        id="sw-mic-select"
                        value={selectedMicValue}
                        onChange={(event) => {
                          const value = event.target.value;
                          if (value === "__unavailable__") return;
                          selectMic(value);
                          emitAudioChanged();
                        }}
                        className={SELECT_CLASS}
                      >
                        <option value="">System default</option>
                        {mics.map((mic, index) => (
                          <option key={mic.deviceId} value={mic.deviceId}>
                            {mic.label || `Microphone ${index + 1}`}
                          </option>
                        ))}
                        {micId && !micOptionsValid && (
                          <option value="__unavailable__">Saved microphone unavailable</option>
                        )}
                      </select>
                    </SelectShell>
                  </Card>

                  <Card>
                    <FieldLabel htmlFor="sw-speaker-select">
                      Speaker
                      <button
                        type="button"
                        onClick={() => void handleRefreshDevices()}
                        disabled={refreshing}
                        aria-label="Refresh audio devices"
                        title="Refresh audio devices"
                        className="ml-2 inline-flex align-middle w-6 h-6 rounded-md items-center justify-center bg-btn-neutral hover:bg-btn-hover text-ink hover:text-ink-strong disabled:opacity-50 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-2 cursor-pointer disabled:cursor-wait"
                      >
                        <RefreshCw
                          className={`w-3 h-3 ${refreshing ? "animate-siva-spin" : ""}`}
                          aria-hidden="true"
                        />
                      </button>
                    </FieldLabel>
                    <SelectShell disabled={!speakerSelectionSupported}>
                      <select
                        id="sw-speaker-select"
                        value={selectedSpeakerValue}
                        disabled={!speakerSelectionSupported}
                        title={
                          speakerSelectionSupported
                            ? undefined
                            : "Output selection is not supported on this device"
                        }
                        onChange={(event) => {
                          const value = event.target.value;
                          if (value === "__unavailable__") return;
                          selectSpeaker(value);
                          emitAudioChanged();
                        }}
                        className={SELECT_CLASS}
                      >
                        <option value="">System default</option>
                        {speakerSelectionSupported &&
                          speakers.map((device, index) => (
                            <option key={device.deviceId} value={device.deviceId}>
                              {device.label || `Speaker ${index + 1}`}
                            </option>
                          ))}
                        {speakerSelectionSupported && speakerId && !speakerOptionsValid && (
                          <option value="__unavailable__">Saved speaker unavailable</option>
                        )}
                      </select>
                    </SelectShell>
                    {!speakerSelectionSupported && (
                      <p className="text-[10.5px] leading-snug text-ink-2">
                        Output selection is not supported on this device.
                      </p>
                    )}
                  </Card>

                  <Card>
                    <FieldLabel htmlFor="sw-talk-mode-select">Talk mode</FieldLabel>
                    <SelectShell>
                      <select
                        id="sw-talk-mode-select"
                        value={talkMode}
                        onChange={(event) => {
                          selectTalkMode(event.target.value as "ptt" | "handsfree");
                          emitAudioChanged();
                        }}
                        className={SELECT_CLASS}
                      >
                        <option value="ptt">Hold to talk</option>
                        <option value="handsfree">Hands-free</option>
                      </select>
                    </SelectShell>
                    <p className="text-[10.5px] leading-snug text-ink-2">
                      Talk mode changes apply next session.
                    </p>
                  </Card>
                </div>
              </div>
            )}

            {section === "ai" && (
              <div>
                <SectionHeading
                  title="AI & LLM"
                  description="Any OpenAI-compatible endpoint. Changes apply next session."
                />
                <div className="flex flex-col gap-3">
                  <Card>
                    <FieldLabel htmlFor="sw-llm-url" aside={<span className="text-[10.5px] text-ink-3">Required</span>}>
                      Base URL
                    </FieldLabel>
                    <input
                      id="sw-llm-url"
                      type="url"
                      value={draft.llm_base_url}
                      onChange={(event) =>
                        setDraft((prev) => ({ ...prev, llm_base_url: event.target.value }))
                      }
                      onBlur={() => void commitText("LLM_BASE_URL", "llm_base_url")}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") event.currentTarget.blur();
                      }}
                      placeholder="http://localhost:4000"
                      className={INPUT_CLASS}
                    />
                    {fieldError && <p className="text-[10.5px] text-danger-text">{fieldError}</p>}
                  </Card>

                  <Card>
                    <FieldLabel htmlFor="sw-llm-key" aside={<span className="text-[10.5px] text-ink-3">Required</span>}>
                      API key
                    </FieldLabel>
                    <div className="flex items-center gap-1.5">
                      <SecretInput
                        id="sw-llm-key"
                        value={draft.llm_key}
                        onChange={(event) => {
                          const value = event.target.value;
                          setDraft((prev) => ({ ...prev, llm_key: value }));
                          if (!value) setShowLlmKey(false);
                        }}
                        onBlur={() => void commitSecret("LLM_API_KEY", "llm_key")}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") event.currentTarget.blur();
                        }}
                        placeholder={settings.llm_key_set ? "••••••••••••" : "Enter API key"}
                        show={showLlmKey}
                        onToggleShow={() => setShowLlmKey((prev) => !prev)}
                      />
                      {settings.llm_key_set && (
                        <button
                          type="button"
                          onClick={() => void clearSecret("LLM_API_KEY", "llm_key")}
                          aria-label="Clear API key"
                          title="Clear API key"
                          className="w-9 h-9 rounded-lg inline-flex items-center justify-center bg-btn-neutral hover:bg-danger text-ink hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger shrink-0 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <KeyStatus isSet={settings.llm_key_set} />
                      <span className="text-[10.5px] leading-snug text-ink-2">
                        Stored locally in .env. Leave blank to keep the saved key.
                      </span>
                    </div>
                  </Card>

                  <Card>
                    <FieldLabel
                      htmlFor="sw-llm-model"
                      aside={
                        <div className="flex items-center gap-2">
                          <span className="text-[10.5px] text-ink-3">Required</span>
                          <button
                            type="button"
                            onClick={() => void loadLlmModels()}
                            disabled={llmModelsState.phase === "loading"}
                            aria-label="Refresh model list"
                            title="Refresh model list"
                            className="w-6 h-6 rounded-md inline-flex items-center justify-center bg-btn-neutral hover:bg-btn-hover text-ink hover:text-ink-strong disabled:opacity-50 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-2 cursor-pointer disabled:cursor-wait"
                          >
                            <RefreshCw
                              className={`w-3 h-3 ${
                                llmModelsState.phase === "loading" ? "animate-siva-spin" : ""
                              }`}
                              aria-hidden="true"
                            />
                          </button>
                        </div>
                      }
                    >
                      Model
                    </FieldLabel>
                    <input
                      id="sw-llm-model"
                      type="text"
                      list="sw-llm-model-options"
                      value={draft.llm_model}
                      onChange={(event) =>
                        setDraft((prev) => ({ ...prev, llm_model: event.target.value }))
                      }
                      onBlur={() => void commitText("LLM_MODEL", "llm_model")}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") event.currentTarget.blur();
                      }}
                      placeholder="claude-local"
                      className={INPUT_CLASS}
                    />
                    <datalist id="sw-llm-model-options">
                      {llmModels.map((model) => (
                        <option key={model} value={model} />
                      ))}
                    </datalist>
                    {llmModelsState.phase === "loading" && (
                      <p className="text-[10.5px] leading-snug text-ink-2">Loading models…</p>
                    )}
                    {llmModelsState.phase === "done" && (
                      <p
                        className={`text-[10.5px] leading-snug ${
                          llmModelsState.ok ? "text-ink-2" : "text-danger-text"
                        }`}
                      >
                        {llmModelsState.message}
                      </p>
                    )}
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <button
                        type="button"
                        onClick={() => void handleTestLlm()}
                        disabled={testState.phase === "testing"}
                        className="h-8 px-3 rounded-lg inline-flex items-center gap-1.5 text-[12px] font-medium bg-accent-1 hover:bg-accent-1/90 text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-2 disabled:opacity-60 cursor-pointer"
                      >
                        {testState.phase === "testing" ? (
                          <Loader2 className="w-3.5 h-3.5 animate-siva-spin" aria-hidden="true" />
                        ) : (
                          <PlugZap className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        {testState.phase === "testing" ? "Testing…" : "Test connection"}
                      </button>
                      {testState.phase === "done" && (
                        <span
                          className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${
                            testState.result.ok ? "text-accent-2" : "text-danger-text"
                          }`}
                        >
                          {testState.result.ok ? (
                            <Check className="w-3 h-3" aria-hidden="true" />
                          ) : (
                            <AlertCircle className="w-3 h-3" aria-hidden="true" />
                          )}
                          {testState.result.message}
                        </span>
                      )}
                    </div>
                  </Card>

                  <Card>
                    <FieldLabel htmlFor="sw-screen-select">Screen capture</FieldLabel>
                    <SelectShell>
                      <select
                        id="sw-screen-select"
                        value={settings.screen}
                        onChange={(event) => void saveKey("SCREEN", event.target.value)}
                        className={SELECT_CLASS}
                      >
                        <option value="off">Off</option>
                        <option value="on">On</option>
                      </select>
                    </SelectShell>
                    <p className="text-[10.5px] leading-snug text-ink-2">
                      Off by default. You can still toggle Screen from the main bar during a session.
                    </p>
                  </Card>

                  <Card>
                    <FieldLabel htmlFor="sw-system-prompt">System prompt</FieldLabel>
                    <textarea
                      id="sw-system-prompt"
                      rows={4}
                      value={draft.system_prompt}
                      onChange={(event) =>
                        setDraft((prev) => ({ ...prev, system_prompt: event.target.value }))
                      }
                      onBlur={() => void commitText("SYSTEM_PROMPT", "system_prompt")}
                      placeholder="Leave empty to use the default SIVA prompt."
                      className="w-full rounded-lg bg-btn-neutral hover:bg-btn-hover px-3 py-2 text-[12px] leading-relaxed text-ink-strong placeholder:text-ink-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-2 resize-y"
                    />
                  </Card>
                </div>
              </div>
            )}

            {section === "speech" && (
              <div>
                <SectionHeading
                  title="Speech"
                  description="Speech-to-text and text-to-speech use Gnani. Changes apply next session."
                />
                <div className="flex flex-col gap-3">
                  <Card>
                    <FieldLabel htmlFor="sw-gnani-key" aside={<span className="text-[10.5px] text-ink-3">Required</span>}>
                      Gnani API key
                    </FieldLabel>
                    <div className="flex items-center gap-1.5">
                      <SecretInput
                        id="sw-gnani-key"
                        value={draft.gnani_key}
                        onChange={(event) => {
                          const value = event.target.value;
                          setDraft((prev) => ({ ...prev, gnani_key: value }));
                          if (!value) setShowGnaniKey(false);
                        }}
                        onBlur={() => void commitSecret("GNANI_API_KEY", "gnani_key")}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") event.currentTarget.blur();
                        }}
                        placeholder={settings.gnani_key_set ? "••••••••••••" : "Enter Gnani API key"}
                        show={showGnaniKey}
                        onToggleShow={() => setShowGnaniKey((prev) => !prev)}
                      />
                      {settings.gnani_key_set && (
                        <button
                          type="button"
                          onClick={() => void clearSecret("GNANI_API_KEY", "gnani_key")}
                          aria-label="Clear Gnani API key"
                          title="Clear Gnani API key"
                          className="w-9 h-9 rounded-lg inline-flex items-center justify-center bg-btn-neutral hover:bg-danger text-ink hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger shrink-0 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <KeyStatus isSet={settings.gnani_key_set} />
                      <span className="text-[10.5px] leading-snug text-ink-2">
                        Shared by speech-to-text and text-to-speech. Stored locally in .env. Leave
                        blank to keep the saved key.
                      </span>
                    </div>
                  </Card>

                  <Card>
                    <div className="text-[12px] font-semibold text-ink-strong">Speech-to-text</div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="flex flex-col gap-1">
                        <FieldLabel htmlFor="sw-stt-model">Model</FieldLabel>
                        <SelectShell>
                          <select
                            id="sw-stt-model"
                            value={settings.stt_model}
                            onChange={(event) => void saveKey("STT_MODEL", event.target.value)}
                            className={SELECT_CLASS}
                          >
                            {catalog.stt_models.map((model) => (
                              <option key={model} value={model}>
                                {model}
                              </option>
                            ))}
                            {!catalog.stt_models.includes(settings.stt_model) && (
                              <option value={settings.stt_model}>{settings.stt_model}</option>
                            )}
                          </select>
                        </SelectShell>
                      </div>
                      <div className="flex flex-col gap-1">
                        <FieldLabel htmlFor="sw-stt-language">Language</FieldLabel>
                        <SelectShell>
                          <select
                            id="sw-stt-language"
                            value={settings.stt_language}
                            onChange={(event) => void saveKey("STT_LANGUAGE", event.target.value)}
                            className={SELECT_CLASS}
                          >
                            <option value="multi">Multi (auto-detect)</option>
                            {catalog.stt_languages.map((lang) => (
                              <option key={lang.code} value={lang.code}>
                                {lang.label} ({lang.code})
                              </option>
                            ))}
                            {settings.stt_language !== "multi" &&
                              !sttLanguageValues.includes(settings.stt_language) && (
                                <option value={settings.stt_language}>{settings.stt_language}</option>
                              )}
                          </select>
                        </SelectShell>
                      </div>
                    </div>
                    <p className="text-[10.5px] leading-snug text-ink-2">
                      Multi auto-detects the spoken language and requires prisma-v3.0.
                    </p>
                  </Card>

                  <Card>
                    <div className="text-[12px] font-semibold text-ink-strong">Text-to-speech</div>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="flex flex-col gap-1">
                        <FieldLabel htmlFor="sw-tts-model">Model</FieldLabel>
                        <SelectShell>
                          <select
                            id="sw-tts-model"
                            value={settings.tts_model}
                            onChange={(event) => void changeTtsModel(event.target.value)}
                            className={SELECT_CLASS}
                          >
                            {catalog.tts_models.map((model) => (
                              <option key={model.id} value={model.id}>
                                {model.id}
                              </option>
                            ))}
                            {!catalog.tts_models.some((model) => model.id === settings.tts_model) && (
                              <option value={settings.tts_model}>{settings.tts_model}</option>
                            )}
                          </select>
                        </SelectShell>
                      </div>
                      <div className="flex flex-col gap-1">
                        <FieldLabel htmlFor="sw-tts-voice">Voice</FieldLabel>
                        <SelectShell>
                          <select
                            id="sw-tts-voice"
                            value={settings.tts_voice}
                            onChange={(event) => void saveKey("TTS_VOICE", event.target.value)}
                            className={SELECT_CLASS}
                          >
                            {ttsVoices.map((voice) => (
                              <option key={voice} value={voice}>
                                {voice}
                              </option>
                            ))}
                            {!ttsVoices.includes(settings.tts_voice) && (
                              <option value={settings.tts_voice}>{settings.tts_voice}</option>
                            )}
                          </select>
                        </SelectShell>
                      </div>
                      <div className="flex flex-col gap-1">
                        <FieldLabel htmlFor="sw-tts-language">Language</FieldLabel>
                        <SelectShell>
                          <select
                            id="sw-tts-language"
                            value={settings.tts_language}
                            onChange={(event) => void saveKey("TTS_LANGUAGE", event.target.value)}
                            className={SELECT_CLASS}
                          >
                            <option value="auto">Auto (match user)</option>
                            {catalog.tts_languages.map((lang) => (
                              <option key={lang.code} value={lang.code}>
                                {lang.label} ({lang.code})
                              </option>
                            ))}
                            {settings.tts_language !== "auto" &&
                              !ttsLanguageValues.includes(settings.tts_language) && (
                                <option value={settings.tts_language}>{settings.tts_language}</option>
                              )}
                          </select>
                        </SelectShell>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <p className="text-[10.5px] leading-snug text-ink-2">
                        Voices depend on the selected model ({ttsVoices.length} available).
                      </p>
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => void handleTestTts()}
                          disabled={ttsTest.phase === "testing"}
                          className="h-8 px-3 rounded-lg inline-flex items-center gap-1.5 text-[12px] font-medium bg-accent-1 hover:bg-accent-1/90 text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-2 disabled:opacity-60 cursor-pointer"
                        >
                          {ttsTest.phase === "testing" ? (
                            <Loader2 className="w-3.5 h-3.5 animate-siva-spin" aria-hidden="true" />
                          ) : (
                            <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          {ttsTest.phase === "testing" ? "Testing…" : "Test voice"}
                        </button>
                        {ttsTest.phase === "done" && (
                          <span
                            className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${
                              ttsTest.ok ? "text-accent-2" : "text-danger-text"
                            }`}
                          >
                            {ttsTest.ok ? (
                              <Check className="w-3 h-3" aria-hidden="true" />
                            ) : (
                              <AlertCircle className="w-3 h-3" aria-hidden="true" />
                            )}
                            {ttsTest.message}
                          </span>
                        )}
                      </div>
                    </div>
                  </Card>
                </div>
              </div>
            )}

            {section === "about" && (
              <div>
                <SectionHeading
                  title="About"
                  description="SIVA desktop voice companion."
                />
                <div className="flex flex-col gap-3">
                  <Card>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[12px] text-ink-2">Version</span>
                      <span className="font-mono text-[11.5px] text-ink">0.1.0</span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[12px] text-ink-2">Shortcut</span>
                      <span className="font-mono text-[11.5px] text-ink">{shortcutLabel}</span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[12px] text-ink-2">Setup</span>
                      <span
                        className={`text-[11.5px] font-medium ${
                          settings.configured ? "text-accent-2" : "text-signal"
                        }`}
                      >
                        {settings.configured ? "Complete" : "Incomplete"}
                      </span>
                    </div>
                    <div className="h-px bg-line/8" aria-hidden="true" />
                    <p className="text-[10.5px] leading-snug text-ink-2">
                      API keys and service settings are stored locally in .env and are never
                      shared with the webview after saving.
                    </p>
                  </Card>

                  <Card>
                    <FieldLabel>LLM Setup</FieldLabel>
                    <ul className="flex flex-col gap-1.5 text-[11.5px]">
                      <li className="flex items-center gap-2">
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            settings.llm_base_url.trim() ? "bg-accent-2" : "bg-signal"
                          }`}
                          aria-hidden="true"
                        />
                        <span className="text-ink-2">LLM base URL</span>
                        <span className="ml-auto text-ink-3">
                          {settings.llm_base_url.trim() ? "Set" : "Missing"}
                        </span>
                      </li>
                      <li className="flex items-center gap-2">
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            settings.llm_model.trim() ? "bg-accent-2" : "bg-signal"
                          }`}
                          aria-hidden="true"
                        />
                        <span className="text-ink-2">LLM model</span>
                        <span className="ml-auto text-ink-3">
                          {settings.llm_model.trim() ? "Set" : "Missing"}
                        </span>
                      </li>
                    </ul>
                  </Card>

                  <Card>
                    <FieldLabel>Speech Setup</FieldLabel>
                    <ul className="flex flex-col gap-1.5 text-[11.5px]">
                      <li className="flex items-center gap-2">
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            settings.gnani_key_set ? "bg-accent-2" : "bg-signal"
                          }`}
                          aria-hidden="true"
                        />
                        <span className="text-ink-2">Gnani API key</span>
                        <span className="ml-auto text-ink-3">
                          {settings.gnani_key_set ? "Set" : "Missing"}
                        </span>
                      </li>
                    </ul>
                  </Card>
                </div>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
