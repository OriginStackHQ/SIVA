export interface ValidationResult {
  valid: boolean;
  error: string | null;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateReleaseEmail(input: string): ValidationResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return { valid: false, error: "Please enter your email address." };
  }
  if (!EMAIL_PATTERN.test(trimmed)) {
    return { valid: false, error: "Enter a valid email address (for example, you@company.com)." };
  }
  return { valid: true, error: null };
}
