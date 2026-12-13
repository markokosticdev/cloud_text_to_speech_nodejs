import { VoiceMicrosoft } from '../../voices/voices_model.js';

/**
 * Wraps content in `<lang>` when a secondary locale is set.
 * When the voice lists secondary locales, the value must be one of them.
 */
export function wrapMicrosoftSecondaryLocale({
  content,
  secondaryLocale,
  voice,
}: {
  content: string;
  secondaryLocale?: string;
  voice?: VoiceMicrosoft;
}): string {
  if (!secondaryLocale) return content;
  const allowed = voice?.secondaryLocales;
  if (allowed && !allowed.includes(secondaryLocale)) {
    throw new Error(
      `Voice ${voice?.code ?? 'unknown'} lists ${allowed.join(', ')}.`,
    );
  }
  return `<lang xml:lang="${secondaryLocale}">${content}</lang>`;
}
