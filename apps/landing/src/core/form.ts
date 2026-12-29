import { validateReleaseEmail } from "./validation";

/**
 * Set this to your waitlist endpoint URL before launch.
 * While empty, the form truthfully reports that it is not yet connected
 * and never shows a fake success message.
 */
export const FORM_ENDPOINT = "";

export type EarlyAccessResult =
  | { ok: true }
  | { ok: false; reason: "invalid"; message: string }
  | { ok: false; reason: "unconfigured"; message: string }
  | { ok: false; reason: "error"; message: string };

export async function submitEarlyAccess(
  rawEmail: string,
  endpoint: string = FORM_ENDPOINT,
  fetchImpl: typeof fetch = fetch
): Promise<EarlyAccessResult> {
  const check = validateReleaseEmail(rawEmail);
  if (!check.valid) {
    return {
      ok: false,
      reason: "invalid",
      message: check.error ?? "Please enter a valid email address.",
    };
  }

  const trimmedEndpoint = endpoint.trim();
  if (!trimmedEndpoint) {
    return {
      ok: false,
      reason: "unconfigured",
      message:
        "Early access signup is not connected yet. Set FORM_ENDPOINT to enable submissions.",
    };
  }

  try {
    const response = await fetchImpl(trimmedEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ email: rawEmail.trim() }),
    });
    if (!response.ok) {
      return {
        ok: false,
        reason: "error",
        message: "Could not save your email right now. Please try again.",
      };
    }
    return { ok: true };
  } catch {
    return {
      ok: false,
      reason: "error",
      message: "Network error. Please check your connection and try again.",
    };
  }
}
