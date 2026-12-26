import { useState } from "react";
import { ChevronDown, RefreshCw } from "lucide-react";
import type { TalkMode } from "../core/session";

interface SettingsPanelProps {
  mics: MediaDeviceInfo[];
  micId: string;
  onSelectMic: (id: string) => void;
  speakers: MediaDeviceInfo[];
  speakerId: string;
  onSelectSpeaker: (id: string) => void;
  speakerSelectionSupported: boolean;
  onRefreshDevices: () => Promise<void>;
  talkMode: TalkMode;
  onSelectTalkMode: (mode: TalkMode) => void;
}

export function SettingsPanel({
  mics,
  micId,
  onSelectMic,
  speakers,
  speakerId,
  onSelectSpeaker,
  speakerSelectionSupported,
  onRefreshDevices,
  talkMode,
  onSelectTalkMode,
}: SettingsPanelProps) {
  const [refreshing, setRefreshing] = useState(false);
  const hasSelectedMic = mics.some((mic) => mic.deviceId === micId);
  const selectedMicValue = micId && !hasSelectedMic ? "__unavailable__" : micId;
  const hasSelectedSpeaker = speakers.some((speaker) => speaker.deviceId === speakerId);
  const selectedSpeakerValue = !speakerSelectionSupported
    ? ""
    : speakerId && !hasSelectedSpeaker
      ? "__unavailable__"
      : speakerId;

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await onRefreshDevices();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <section
      id="siva-settings-region"
      aria-label="Voice settings"
      className="no-drag border-t border-white/[0.08] px-4 pt-2.5 pb-3 flex flex-col gap-2"
    >
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="siva-mic-select"
            className="text-[11px] font-medium tracking-[0.02em] text-[#8492AF] select-none"
          >
            Microphone
          </label>
          <button
            type="button"
            onClick={() => void handleRefresh()}
            disabled={refreshing}
            aria-label="Refresh audio devices"
            title="Refresh audio devices"
            className="w-6 h-6 rounded-md inline-flex items-center justify-center text-[#9AA8C5] hover:text-[#F4F6FC] hover:bg-white/[0.08] disabled:opacity-50 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7CACF8] cursor-pointer disabled:cursor-wait"
          >
            <RefreshCw
              className={`w-3 h-3 ${refreshing ? "animate-siva-spin" : ""}`}
              aria-hidden="true"
            />
          </button>
        </div>

        <div className="relative">
          <select
            id="siva-mic-select"
            value={selectedMicValue}
            onChange={(event) => {
              const value = event.target.value;
              if (value !== "__unavailable__") onSelectMic(value);
            }}
            className="w-full h-8 appearance-none rounded-lg border border-white/[0.11] bg-white/[0.05] hover:bg-white/[0.08] pl-2.5 pr-8 text-[12px] text-[#E8EEFA] [color-scheme:dark] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7CACF8] cursor-pointer"
          >
            <option value="">System default</option>
            {mics.map((mic, index) => (
              <option key={mic.deviceId} value={mic.deviceId}>
                {mic.label || `Microphone ${index + 1}`}
              </option>
            ))}
            {micId && !hasSelectedMic && (
              <option value="__unavailable__">Saved microphone unavailable</option>
            )}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#8492AF]"
            aria-hidden="true"
          />
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <label
          htmlFor="siva-speaker-select"
          className="text-[11px] font-medium tracking-[0.02em] text-[#8492AF] select-none"
        >
          Speaker
        </label>
        <div className="relative">
          <select
            id="siva-speaker-select"
            value={selectedSpeakerValue}
            disabled={!speakerSelectionSupported}
            onChange={(event) => {
              const value = event.target.value;
              if (value !== "__unavailable__") onSelectSpeaker(value);
            }}
            title={
              speakerSelectionSupported
                ? undefined
                : "Output selection is not supported on this device"
            }
            className="w-full h-8 appearance-none rounded-lg border border-white/[0.11] bg-white/[0.05] hover:bg-white/[0.08] disabled:hover:bg-white/[0.05] pl-2.5 pr-8 text-[12px] text-[#E8EEFA] [color-scheme:dark] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7CACF8] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <option value="">System default</option>
            {speakerSelectionSupported &&
              speakers.map((device, index) => (
                <option key={device.deviceId} value={device.deviceId}>
                  {device.label || `Speaker ${index + 1}`}
                </option>
              ))}
            {speakerSelectionSupported && speakerId && !hasSelectedSpeaker && (
              <option value="__unavailable__">Saved speaker unavailable</option>
            )}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#8492AF]"
            aria-hidden="true"
          />
        </div>
        {!speakerSelectionSupported && (
          <p className="text-[10.5px] leading-snug text-[#8492AF]/80">
            Output selection is not supported on this device.
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <label
          htmlFor="siva-talk-mode-select"
          className="text-[11px] font-medium tracking-[0.02em] text-[#8492AF] select-none"
        >
          Talk mode
        </label>
        <div className="relative">
          <select
            id="siva-talk-mode-select"
            value={talkMode}
            onChange={(event) => onSelectTalkMode(event.target.value as TalkMode)}
            className="w-full h-8 appearance-none rounded-lg border border-white/[0.11] bg-white/[0.05] hover:bg-white/[0.08] pl-2.5 pr-8 text-[12px] text-[#E8EEFA] [color-scheme:dark] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7CACF8] cursor-pointer"
          >
            <option value="ptt">Hold to talk</option>
            <option value="handsfree">Hands-free</option>
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#8492AF]"
            aria-hidden="true"
          />
        </div>
        <p className="text-[10.5px] leading-snug text-[#8492AF]/80">
          Talk mode changes apply next session.
        </p>
      </div>
    </section>
  );
}
