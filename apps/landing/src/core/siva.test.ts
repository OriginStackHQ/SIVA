import test from "node:test";
import assert from "node:assert/strict";
import {
  INITIAL_SESSION_STATE,
  getSessionButtonState,
  isSessionRunningOrStarting,
  sessionReducer,
} from "./session";
import {
  formatLanguageLabel,
  isSilentReply,
  sanitizeTranscriptText,
} from "./transcriptFilter";
import { resolveTheme } from "./theme";
import { validateReleaseEmail } from "./validation";
import { SIVA_LANGUAGES, getLanguageByCode, splitRevealUnits } from "./languages";
import { getWidgetStateConfig, type WidgetState } from "./widget";
import { submitEarlyAccess } from "./form";

test("session lifecycle transitions through start, ready, user, assistant, interrupt, and stop", () => {
  let state = sessionReducer(INITIAL_SESSION_STATE, { type: "START_REQUESTED", mode: "handsfree" });
  assert.equal(state.status, "Starting");
  assert.equal(getSessionButtonState(state).disabled, true);
  assert.equal(isSessionRunningOrStarting(state), true);

  state = sessionReducer(state, { type: "SESSION_READY" });
  assert.equal(state.status, "Listening");
  assert.equal(getSessionButtonState(state).label, "Stop");

  state = sessionReducer(state, { type: "USER_INTERIM", text: "Hello [SCREEN]", language: "en-in" });
  assert.equal(state.status, "Hearing you");
  assert.equal(state.transcripts.length, 1);
  assert.equal(state.transcripts[0].text, "Hello");
  assert.equal(state.transcripts[0].language, "English");
  assert.equal(state.transcripts[0].isFinal, false);

  state = sessionReducer(state, { type: "USER_FINAL", text: "Hello SIVA", language: "en-in" });
  assert.equal(state.transcripts[0].isFinal, true);
  assert.equal(state.transcripts[0].text, "Hello SIVA");

  state = sessionReducer(state, { type: "ASSISTANT_DELTA", text: "I am listening", mode: "replace" });
  assert.equal(state.status, "Speaking");
  assert.equal(state.transcripts.length, 2);

  state = sessionReducer(state, { type: "ASSISTANT_INTERRUPT" });
  assert.equal(state.transcripts[1].isFinal, true);
  assert.equal(state.transcripts[1].interrupted, true);
  assert.equal(state.activeAssistantRaw, "");

  state = sessionReducer(state, { type: "STOP_REQUESTED" });
  assert.equal(state.status, "Stopped");
  assert.equal(state.transcripts.length, 0);
  assert.equal(getSessionButtonState(state).label, "Live");
});

test("transcriptFilter sanitizes markers, streaming partial tags, and formats languages", () => {
  assert.equal(sanitizeTranscriptText("Look at [SCREEN] this line"), "Look at this line");
  assert.equal(sanitizeTranscriptText("Testing [SCR", { isStreaming: true }), "Testing");
  assert.equal(isSilentReply("  [SILENT]  "), true);
  assert.equal(isSilentReply("[SILENT] Done"), false);
  assert.equal(formatLanguageLabel("mr-in"), "Marathi");
  assert.equal(formatLanguageLabel("hi-in"), "Hindi");
  assert.equal(formatLanguageLabel("ja"), "Japanese");
});

test("resolveTheme handles explicit light and dark preferences", () => {
  assert.equal(resolveTheme("light"), "light");
  assert.equal(resolveTheme("dark"), "dark");
});

test("validateReleaseEmail enforces required and well-formed email addresses", () => {
  assert.equal(validateReleaseEmail("").valid, false);
  assert.equal(validateReleaseEmail("invalid-email").valid, false);
  assert.equal(validateReleaseEmail("dev@siva.app").valid, true);
});

test("SIVA_LANGUAGES contains the exact 10 brief languages and flags Indian drafts for review", () => {
  assert.equal(SIVA_LANGUAGES.length, 10);
  const codes = SIVA_LANGUAGES.map((l) => l.code);
  assert.deepEqual(codes, ["en", "hi", "bn", "gu", "kn", "ml", "mr", "pa", "ta", "te"]);
  assert.equal(getLanguageByCode("en").needsNativeReview, false);
  assert.equal(getLanguageByCode("ta").needsNativeReview, true);
  assert.equal(getLanguageByCode("unknown").code, "en");
});

test("splitRevealUnits splits Latin by character and Indian scripts by word", () => {
  const latin = splitRevealUnits("File menu", "latin");
  assert.equal(latin.length, 9);
  assert.equal(latin.join(""), "File menu");

  const hindi = splitRevealUnits("इसे PDF में सेव करें", "indic");
  assert.equal(hindi.join(""), "इसे PDF में सेव करें");
  assert.ok(hindi.includes("इसे"));
  assert.ok(hindi.includes("करें"));
});

test("widget state config maps all 6 exact brief states", () => {
  const states: WidgetState[] = ["stopped", "ready", "hearing", "thinking", "speaking", "muted"];
  const labels = states.map((s) => getWidgetStateConfig(s).statusLabel);
  assert.deepEqual(labels, [
    "Stopped",
    "Ready",
    "Hearing you",
    "Thinking",
    "Speaking",
    "Ready · Muted",
  ]);
  assert.equal(getWidgetStateConfig("stopped").mainButtonLabel, "Live");
  assert.equal(getWidgetStateConfig("ready").mainButtonLabel, "Hold to talk");
  assert.equal(getWidgetStateConfig("hearing").mainButtonLabel, "Talking…");
  assert.equal(getWidgetStateConfig("muted").mainButtonVariant, "muted-hold");
});

test("submitEarlyAccess never fakes success when FORM_ENDPOINT is empty", async () => {
  const invalid = await submitEarlyAccess("not-an-email", "");
  assert.equal(invalid.ok, false);
  if (!invalid.ok) assert.equal(invalid.reason, "invalid");

  const unconfigured = await submitEarlyAccess("person@example.com", "");
  assert.equal(unconfigured.ok, false);
  if (!unconfigured.ok) assert.equal(unconfigured.reason, "unconfigured");

  const mockOk = (async () => new Response("{}", { status: 200 })) as typeof fetch;
  const sent = await submitEarlyAccess("person@example.com", "https://example.com/waitlist", mockOk);
  assert.equal(sent.ok, true);

  const mockFail = (async () => new Response("err", { status: 500 })) as typeof fetch;
  const failed = await submitEarlyAccess("person@example.com", "https://example.com/waitlist", mockFail);
  assert.equal(failed.ok, false);
  if (!failed.ok) assert.equal(failed.reason, "error");
});
