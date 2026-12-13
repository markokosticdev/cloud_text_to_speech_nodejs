import { VoiceMicrosoft } from '../../voices/voices_model.js';
import { languageCodeFromVoiceName } from '../../../common/locale/voice_language.js';
import { prosodyWrap } from '../../../common/convert/input/ssml/prosody_wrap.js';
import { wrapMicrosoftSecondaryLocale } from './secondary_locale.js';

/**
 * Microsoft speech synthesis requires an SSML document, including the plain-text path.
 */
export function microsoftSpeakDocument(
  voice: VoiceMicrosoft | undefined,
  voiceId: string | undefined,
  rate: string,
  pitch: string,
  inner: string,
  secondaryLocale?: string,
): string {
  const name = voice?.code ?? voiceId;
  if (!name) {
    throw new Error('Either voice or voiceId must be provided.');
  }

  const lang = voice?.locale?.code ?? languageCodeFromVoiceName(name);
  const genderAttr = voice?.gender ? ` xml:gender="${voice.gender}"` : '';
  const spoken = wrapMicrosoftSecondaryLocale({
    content: inner,
    secondaryLocale,
    voice,
  });

  return `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${lang}">
        <voice xml:lang="${lang}"${genderAttr} name="${name}">
          ${prosodyWrap(rate, pitch, spoken)}
        </voice>
      </speak>`;
}
