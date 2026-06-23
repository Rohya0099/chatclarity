export function normalizeMessageText(value) {
  return String(value || "")
    .replace(/[\t\f\v ]+/g, " ")
    .trim();
}

export function detectMergedTextRisk(value) {
  const text = normalizeMessageText(value);
  const tokens = text.match(/[\p{L}]{8,}/gu) || [];

  const mergedPatterns = [
    /hihow/i,
    /howareyou/i,
    /areyoufree/i,
    /areyou/i,
    /youfree/i,
    /imissyou/i,
    /missyou/i,
    /goodnight/i,
    /kalmilte/i,
    /miltehai/i,
    /tufree/i,
    /udyafree/i,
    /kaykartoy/i
  ];

  const mergedTokens = tokens.filter((token) =>
    mergedPatterns.some((pattern) => pattern.test(token))
  );

  const punctuationTightMerge =
    /[A-Za-z],[A-Za-z]{5,}|[A-Za-z]{5,}[?!][A-Za-z]/.test(text);

  return {
    hasMergedTextRisk: mergedTokens.length > 0 || punctuationTightMerge,
    mergedTokens
  };
}
