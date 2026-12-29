import { ChevronDown } from "lucide-react";
import type { TalkMode } from "../../core/session";
import { THEME_OPTIONS, type ThemeId } from "../../core/theme";

interface SettingsPanelProps {
  talkMode: TalkMode;
  onSelectTalkMode: (mode: TalkMode) => void;
  theme: ThemeId;
  onSelectTheme: (theme: ThemeId) => void;
  shortcutLabel: string;
}

export function SettingsPanel({
  talkMode,
  onSelectTalkMode,
  theme,
  onSelectTheme,
  shortcutLabel,
}: SettingsPanelProps) {
  return (
    <section
      id="siva-settings-region"
      aria-label="Voice settings"
      className="border-t border-line/10 px-4 pt-3 pb-3.5 flex flex-col gap-2.5"
    >
      <div className="flex flex-col gap-1">
        <label
          htmlFor="siva-demo-talk-mode"
          className="text-[11px] font-medium tracking-[0.02em] text-ink-2 select-none"
        >
          Talk mode
        </label>
        <div className="relative">
          <select
            id="siva-demo-talk-mode"
            value={talkMode}
            onChange={(event) => onSelectTalkMode(event.target.value as TalkMode)}
            className="w-full h-8 appearance-none rounded-lg bg-btn-neutral hover:bg-btn-hover pl-2.5 pr-8 text-[12px] text-ink-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-1 cursor-pointer"
          >
            <option value="ptt">Hold to talk</option>
            <option value="handsfree">Hands-free</option>
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-ink-3"
            aria-hidden="true"
          />
        </div>
        <p className="text-[11px] leading-snug text-ink-3">
          Switch between push-to-talk and open listening.
        </p>
      </div>

      <div className="flex flex-col gap-1">
        <label
          htmlFor="siva-demo-theme"
          className="text-[11px] font-medium tracking-[0.02em] text-ink-2 select-none"
        >
          Theme
        </label>
        <div className="relative">
          <select
            id="siva-demo-theme"
            value={theme}
            onChange={(event) => onSelectTheme(event.target.value as ThemeId)}
            className="w-full h-8 appearance-none rounded-lg bg-btn-neutral hover:bg-btn-hover pl-2.5 pr-8 text-[12px] text-ink-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-1 cursor-pointer"
          >
            {THEME_OPTIONS.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-ink-3"
            aria-hidden="true"
          />
        </div>
      </div>

      <p className="text-[11px] leading-snug text-ink-3">
        Global shortcut:{" "}
        <span className="font-mono text-[10.5px] text-ink">{shortcutLabel}</span>
      </p>

      <p className="text-[11px] leading-snug text-ink-3">
        Preview controls only. In the app, Settings opens in its own window with
        Audio, AI &amp; LLM, Speech and About.
      </p>
    </section>
  );
}
