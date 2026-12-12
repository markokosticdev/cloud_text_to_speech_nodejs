/**
 * Reads a BCP-47 language tag from a provider voice id such as
 * `en-US-Neural2-A` or `en-US-AriaNeural`.
 */
export function languageCodeFromVoiceName(voiceName: string): string {
  const match = /^([a-z]{2,3}-[A-Za-z]{2,4})/.exec(voiceName);
  if (!match) {
    throw new Error(
      `Voice "${voiceName}" has no language code. Provide a voice with a locale, or a voice id like en-US-AriaNeural.`,
    );
  }
  return match[1];
}
