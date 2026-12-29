export type WidgetState =
  | "stopped"
  | "ready"
  | "hearing"
  | "thinking"
  | "speaking"
  | "muted";

export type OrbVisualMode =
  | "stopped"
  | "ready"
  | "hearing"
  | "thinking"
  | "speaking"
  | "muted";

export interface WidgetStateConfig {
  state: WidgetState;
  statusLabel: string;
  mainButtonLabel: string;
  mainButtonVariant: "live" | "hold" | "talking" | "muted-hold";
  showStopButton: boolean;
  orbMode: OrbVisualMode;
  statusColorClass: string;
  description: string;
}

export const WIDGET_STATE_CONFIG: Record<WidgetState, WidgetStateConfig> = {
  stopped: {
    state: "stopped",
    statusLabel: "Stopped",
    mainButtonLabel: "Live",
    mainButtonVariant: "live",
    showStopButton: false,
    orbMode: "stopped",
    statusColorClass: "text-[#BDC1C6]",
    description: "Waiting to start. Microphone is released.",
  },
  ready: {
    state: "ready",
    statusLabel: "Ready",
    mainButtonLabel: "Hold to talk",
    mainButtonVariant: "hold",
    showStopButton: true,
    orbMode: "ready",
    statusColorClass: "text-[#8AB4F8]",
    description: "Session open. Ready when you hold to talk.",
  },
  hearing: {
    state: "hearing",
    statusLabel: "Hearing you",
    mainButtonLabel: "Talking…",
    mainButtonVariant: "talking",
    showStopButton: true,
    orbMode: "hearing",
    statusColorClass: "text-[#81C995]",
    description: "Listening to your question.",
  },
  thinking: {
    state: "thinking",
    statusLabel: "Thinking",
    mainButtonLabel: "Hold to talk",
    mainButtonVariant: "hold",
    showStopButton: true,
    orbMode: "thinking",
    statusColorClass: "text-[#BDC1C6]",
    description: "Preparing the next single step.",
  },
  speaking: {
    state: "speaking",
    statusLabel: "Speaking",
    mainButtonLabel: "Hold to talk",
    mainButtonVariant: "hold",
    showStopButton: true,
    orbMode: "speaking",
    statusColorClass: "text-[#81C995]",
    description: "Reading the step aloud with live text.",
  },
  muted: {
    state: "muted",
    statusLabel: "Ready · Muted",
    mainButtonLabel: "Hold to talk",
    mainButtonVariant: "muted-hold",
    showStopButton: true,
    orbMode: "muted",
    statusColorClass: "text-[#FDD663]",
    description: "Microphone muted without ending the session.",
  },
};

export function getWidgetStateConfig(state: WidgetState): WidgetStateConfig {
  return WIDGET_STATE_CONFIG[state];
}
