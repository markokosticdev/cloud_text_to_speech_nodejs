import { ConvertTextOptionsMicrosoft } from '../../convert_text_options.js';
import { TextBase } from '../../../../common/convert/input/text/text_base.js';
import { VoiceMicrosoft } from '../../../voices/voices_model.js';
import { microsoftSpeakDocument } from '../speak_document.js';

export class TextMicrosoft extends TextBase<
  VoiceMicrosoft,
  ConvertTextOptionsMicrosoft
> {
  readonly secondaryLocale?: string;

  constructor({
    secondaryLocale,
    ...rest
  }: {
    text?: string;
    textChunks?: string[];
    rate: string;
    pitch: string;
    voice?: VoiceMicrosoft;
    voiceId?: string;
    options: ConvertTextOptionsMicrosoft;
    secondaryLocale?: string;
  }) {
    super(rest);
    this.secondaryLocale = secondaryLocale;
  }

  protected textRootTemplate(text: string): string {
    return microsoftSpeakDocument(
      this.voice,
      this.voiceId,
      this.rate,
      this.pitch,
      text,
      this.secondaryLocale,
    );
  }
}
