export function pickLocalized(
  enValue: string | null | undefined,
  taValue: string | null | undefined,
  language: string,
): string {
  if (language === "ta" && taValue && taValue.trim()) {
    return taValue;
  }
  return enValue ?? "";
}
