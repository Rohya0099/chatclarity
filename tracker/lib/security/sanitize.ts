const CONTROL_CHARS_EXCEPT_WHITESPACE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const ANGLE_BRACKETS = /[<>]/g;
const WHITESPACE = /\s+/g;

export function sanitizeUserText(value: unknown, fallback = ""): string {
  if (typeof value !== "string") {
    return fallback;
  }

  return value
    .replace(CONTROL_CHARS_EXCEPT_WHITESPACE, "")
    .replace(ANGLE_BRACKETS, "")
    .replace(WHITESPACE, " ")
    .trim();
}

export function sanitizeMultilineUserText(value: unknown, fallback = ""): string {
  if (typeof value !== "string") {
    return fallback;
  }

  return value
    .replace(CONTROL_CHARS_EXCEPT_WHITESPACE, "")
    .replace(ANGLE_BRACKETS, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
