import { ConvertTextOptionsMicrosoft } from '../../convert_text_options.js';
import { TextBase } from '../../../../common/convert/input/text/text_base.js';
import { VoiceMicrosoft } from '../../../voices/voices_model.js';
import { microsoftSpeakDocument } from '../speak_document.js';

export class TextMicrosoft extends TextBase<
  VoiceMicrosoft,
  ConvertTextOptionsMicrosoft
> {
  protected textRootTemplate(text: string): string {
    return microsoftSpeakDocument(
      this.voice,
      this.voiceId,
      this.rate,
      this.pitch,
      text,
    );
  }
}
