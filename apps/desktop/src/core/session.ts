import {
  formatLanguageLabel,
  isSilentReply,
  sanitizeTranscriptText,
} from "./transcriptFilter";

export type SessionStatus =
  | "Stopped"
  | "Starting"
  | "Ready"
  | "Listening"
  | "Hearing you"
  | "Thinking"
  | "Speaking"
  | "Error";

export type TalkMode = "ptt" | "handsfree";

export type SpeakerRole = "user" | "assistant";

export interface TranscriptEntry {
  id: string;
  role: SpeakerRole;
  text: string;
  isFinal: boolean;
  language?: string;
  interrupted?: boolean;
  timestamp: number;
}

export interface SivaSessionState {
  status: SessionStatus;
  isReady: boolean;
  talkMode: TalkMode;
  pttHeld: boolean;
  screenEnabled: boolean;
  muted: boolean;
  errorMessage: string | null;
  transcripts: TranscriptEntry[];
  activeUserEntryId: string | null;
  activeAssistantEntryId: string | null;
  activeAssistantRaw: string;
  nextSequence: number;
}

export type SessionAction =
  | { type: "START_REQUESTED"; mode: TalkMode }
  | { type: "SESSION_READY" }
  | { type: "STOP_REQUESTED" }
  | { type: "CLEAR_TRANSCRIPT" }
  | { type: "SET_PTT_HELD"; held: boolean }
  | { type: "SET_STATUS"; status: Exclude<SessionStatus, "Error"> }
  | { type: "ENGINE_ERROR"; message: string }
  | { type: "TOGGLE_MUTE" }
  | { type: "SET_MUTED"; muted: boolean }
  | { type: "TOGGLE_SCREEN" }
  | { type: "SET_SCREEN"; enabled: boolean }
  | { type: "USER_INTERIM"; text: string; language?: string; timestamp?: number }
  | { type: "USER_FINAL"; text: string; language?: string; timestamp?: number }
  | {
      type: "ASSISTANT_DELTA";
      text: string;
      mode?: "append" | "replace";
      timestamp?: number;
    }
  | { type: "ASSISTANT_FINAL"; text?: string; timestamp?: number }
  | { type: "ASSISTANT_INTERRUPT" }
  | { type: "ASSISTANT_SILENT" };

export const INITIAL_SESSION_STATE: SivaSessionState = {
  status: "Stopped",
  isReady: false,
  talkMode: "ptt",
  pttHeld: false,
  screenEnabled: false,
  muted: false,
  errorMessage: null,
  transcripts: [],
  activeUserEntryId: null,
  activeAssistantEntryId: null,
  activeAssistantRaw: "",
  nextSequence: 1,
};

function restingStatus(state: Pick<SivaSessionState, "talkMode" | "pttHeld">): SessionStatus {
  if (state.talkMode !== "ptt") return "Listening";
  return state.pttHeld ? "Hearing you" : "Ready";
}

export interface SessionButtonState {
  label: "Live" | "Starting" | "Stop";
  disabled: boolean;
  action: "start" | "stop" | "none";
  isActive: boolean;
}

export function getSessionButtonState(
  state: Pick<SivaSessionState, "status" | "isReady">
): SessionButtonState {
  if (state.status === "Starting") {
    return { label: "Starting", disabled: true, action: "none", isActive: false };
  }
  if (state.isReady) {
    return { label: "Stop", disabled: false, action: "stop", isActive: true };
  }
  return { label: "Live", disabled: false, action: "start", isActive: false };
}

export function isSessionRunningOrStarting(
  state: Pick<SivaSessionState, "status" | "isReady">
): boolean {
  return state.status === "Starting" || state.isReady;
}

export function sessionReducer(
  state: SivaSessionState,
  action: SessionAction
): SivaSessionState {
  switch (action.type) {
    case "START_REQUESTED":
      return {
        ...state,
        status: "Starting",
        isReady: false,
        talkMode: action.mode,
        pttHeld: false,
        errorMessage: null,
        transcripts: [],
        activeUserEntryId: null,
        activeAssistantEntryId: null,
        activeAssistantRaw: "",
      };

    case "SESSION_READY":
      return {
        ...state,
        status: restingStatus(state),
        isReady: true,
        errorMessage: null,
      };

    case "STOP_REQUESTED":
      return {
        ...state,
        status: "Stopped",
        isReady: false,
        pttHeld: false,
        muted: false,
        errorMessage: null,
        transcripts: [],
        activeUserEntryId: null,
        activeAssistantEntryId: null,
        activeAssistantRaw: "",
      };

    case "CLEAR_TRANSCRIPT": {
      const midTurn =
        state.status === "Hearing you" ||
        state.status === "Thinking" ||
        state.status === "Speaking";
      return {
        ...state,
        status: state.isReady && midTurn ? restingStatus(state) : state.status,
        transcripts: [],
        activeUserEntryId: null,
        activeAssistantEntryId: null,
        activeAssistantRaw: "",
      };
    }

    case "SET_PTT_HELD": {
      if (state.pttHeld === action.held) return state;
      const status =
        action.held && state.isReady && state.talkMode === "ptt"
          ? "Hearing you"
          : state.status;
      return { ...state, pttHeld: action.held, status };
    }

    case "SET_STATUS": {
      if (!state.isReady && action.status !== "Stopped" && action.status !== "Starting") {
        return state;
      }
      if (action.status === "Thinking" && state.talkMode === "ptt" && state.pttHeld) {
        return state;
      }
      const status = action.status === "Listening" ? restingStatus(state) : action.status;
      return { ...state, status, errorMessage: null };
    }

    case "ENGINE_ERROR":
      return {
        ...state,
        status: "Error",
        isReady: false,
        errorMessage: action.message.trim() || "Speech engine error.",
        activeUserEntryId: null,
        activeAssistantEntryId: null,
        activeAssistantRaw: "",
      };

    case "TOGGLE_MUTE":
      return { ...state, muted: !state.muted };

    case "SET_MUTED":
      return { ...state, muted: action.muted };

    case "TOGGLE_SCREEN":
      return { ...state, screenEnabled: !state.screenEnabled };

    case "SET_SCREEN":
      return { ...state, screenEnabled: action.enabled };

    case "USER_INTERIM": {
      const cleaned = sanitizeTranscriptText(action.text, { isStreaming: true });
      if (!cleaned) return state;

      const language = formatLanguageLabel(action.language);
      const timestamp = action.timestamp ?? Date.now();

      if (state.activeUserEntryId) {
        return {
          ...state,
          status: state.isReady ? "Hearing you" : state.status,
          transcripts: state.transcripts.map((entry) =>
            entry.id === state.activeUserEntryId
              ? {
                  ...entry,
                  text: cleaned,
                  isFinal: false,
                  language: language ?? entry.language,
                }
              : entry
          ),
        };
      }

      const id = `u-${state.nextSequence}`;
      return {
        ...state,
        status: state.isReady ? "Hearing you" : state.status,
        transcripts: [
          ...state.transcripts,
          {
            id,
            role: "user",
            text: cleaned,
            isFinal: false,
            language,
            timestamp,
          },
        ],
        activeUserEntryId: id,
        nextSequence: state.nextSequence + 1,
      };
    }

    case "USER_FINAL": {
      const cleaned = sanitizeTranscriptText(action.text, { isStreaming: false });
      const language = formatLanguageLabel(action.language);
      const timestamp = action.timestamp ?? Date.now();

      if (!cleaned) {
        if (state.activeUserEntryId) {
          return {
            ...state,
            transcripts: state.transcripts.filter(
              (entry) => entry.id !== state.activeUserEntryId
            ),
            activeUserEntryId: null,
          };
        }
        return state;
      }

      if (state.activeUserEntryId) {
        return {
          ...state,
          transcripts: state.transcripts.map((entry) =>
            entry.id === state.activeUserEntryId
              ? {
                  ...entry,
                  text: cleaned,
                  isFinal: true,
                  language: language ?? entry.language,
                }
              : entry
          ),
          activeUserEntryId: null,
        };
      }

      const id = `u-${state.nextSequence}`;
      return {
        ...state,
        transcripts: [
          ...state.transcripts,
          {
            id,
            role: "user",
            text: cleaned,
            isFinal: true,
            language,
            timestamp,
          },
        ],
        activeUserEntryId: null,
        nextSequence: state.nextSequence + 1,
      };
    }

    case "ASSISTANT_SILENT": {
      const nextStatus: SessionStatus =
        state.isReady && state.status === "Thinking" ? restingStatus(state) : state.status;
      return {
        ...state,
        status: nextStatus,
        transcripts: state.activeAssistantEntryId
          ? state.transcripts.filter((entry) => entry.id !== state.activeAssistantEntryId)
          : state.transcripts,
        activeAssistantEntryId: null,
        activeAssistantRaw: "",
      };
    }

    case "ASSISTANT_DELTA": {
      const mode = action.mode ?? "append";
      const nextRaw =
        mode === "replace" ? action.text : state.activeAssistantRaw + action.text;

      if (isSilentReply(nextRaw)) {
        return sessionReducer(state, { type: "ASSISTANT_SILENT" });
      }

      const cleaned = sanitizeTranscriptText(nextRaw, { isStreaming: true });
      if (!cleaned) {
        return { ...state, activeAssistantRaw: nextRaw };
      }

      const timestamp = action.timestamp ?? Date.now();
      const nextStatus: SessionStatus = state.isReady ? "Speaking" : state.status;

      if (state.activeAssistantEntryId) {
        return {
          ...state,
          status: nextStatus,
          activeAssistantRaw: nextRaw,
          transcripts: state.transcripts.map((entry) =>
            entry.id === state.activeAssistantEntryId
              ? { ...entry, text: cleaned, isFinal: false }
              : entry
          ),
        };
      }

      const id = `a-${state.nextSequence}`;
      return {
        ...state,
        status: nextStatus,
        transcripts: [
          ...state.transcripts,
          {
            id,
            role: "assistant",
            text: cleaned,
            isFinal: false,
            timestamp,
          },
        ],
        activeAssistantEntryId: id,
        activeAssistantRaw: nextRaw,
        nextSequence: state.nextSequence + 1,
      };
    }

    case "ASSISTANT_FINAL": {
      const nextRaw =
        action.text !== undefined ? action.text : state.activeAssistantRaw;

      if (!nextRaw.trim() || isSilentReply(nextRaw)) {
        const nextStatus: SessionStatus = state.isReady ? restingStatus(state) : state.status;
        return {
          ...state,
          status: nextStatus,
          transcripts: state.activeAssistantEntryId
            ? state.transcripts.filter((entry) => entry.id !== state.activeAssistantEntryId)
            : state.transcripts,
          activeAssistantEntryId: null,
          activeAssistantRaw: "",
        };
      }

      const cleaned = sanitizeTranscriptText(nextRaw, { isStreaming: false });
      if (!cleaned) {
        const nextStatus: SessionStatus =
          state.isReady && state.status === "Thinking" ? restingStatus(state) : state.status;
        return {
          ...state,
          status: nextStatus,
          transcripts: state.activeAssistantEntryId
            ? state.transcripts.filter((entry) => entry.id !== state.activeAssistantEntryId)
            : state.transcripts,
          activeAssistantEntryId: null,
          activeAssistantRaw: "",
        };
      }

      const timestamp = action.timestamp ?? Date.now();
      const nextStatus: SessionStatus = state.isReady ? restingStatus(state) : state.status;

      if (state.activeAssistantEntryId) {
        return {
          ...state,
          status: nextStatus,
          transcripts: state.transcripts.map((entry) =>
            entry.id === state.activeAssistantEntryId
              ? { ...entry, text: cleaned, isFinal: true }
              : entry
          ),
          activeAssistantEntryId: null,
          activeAssistantRaw: "",
        };
      }

      const id = `a-${state.nextSequence}`;
      return {
        ...state,
        status: nextStatus,
        transcripts: [
          ...state.transcripts,
          {
            id,
            role: "assistant",
            text: cleaned,
            isFinal: true,
            timestamp,
          },
        ],
        activeAssistantEntryId: null,
        activeAssistantRaw: "",
        nextSequence: state.nextSequence + 1,
      };
    }

    case "ASSISTANT_INTERRUPT": {
      if (!state.activeAssistantEntryId) {
        return { ...state, activeAssistantRaw: "" };
      }

      return {
        ...state,
        transcripts: state.transcripts.map((entry) =>
          entry.id === state.activeAssistantEntryId
            ? { ...entry, isFinal: true, interrupted: true }
            : entry
        ),
        activeAssistantEntryId: null,
        activeAssistantRaw: "",
      };
    }

    default:
      return state;
  }
}
