const preferredNonStandardEngines = ['neural', 'long-form', 'generative'] as const;

/**
 * Chooses the Polly `Engine` field.
 *
 * An explicit [requested] engine is sent, and it must be one the voice lists
 * when that list is not empty. When the caller omits it, `Engine` is omitted
 * if the voice supports `standard` or lists no engines. Polly then uses
 * standard. A non-standard engine is sent only when standard is unsupported,
 * preferring neural, then long-form, then generative.
 */
export function resolveAmazonEngine({
  supported,
  requested,
  voiceCode,
}: {
  supported?: readonly string[];
  requested?: string;
  voiceCode?: string;
}): string | undefined {
  const listed = (supported ?? [])
    .map((engine) => engine.trim().toLowerCase())
    .filter((engine) => engine.length > 0);
  const selected = requested?.trim().toLowerCase();
  if (selected) {
    if (listed.length > 0 && !listed.includes(selected)) {
      throw new Error(
        `Voice ${voiceCode ?? 'unknown'} lists ${listed.join(', ')}.`,
      );
    }
    return selected;
  }
  if (listed.length === 0 || listed.includes('standard')) {
    return undefined;
  }
  return (
    preferredNonStandardEngines.find((engine) => listed.includes(engine)) ??
    listed[0]
  );
}
