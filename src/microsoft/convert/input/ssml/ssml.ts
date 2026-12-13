import { ConvertSsmlOptionsMicrosoft } from '../../convert_ssml_options.js';
import { SsmlBase } from '../../../../common/convert/input/ssml/ssml_base.js';
import { VoiceMicrosoft } from '../../../voices/voices_model.js';
import { microsoftSpeakDocument } from '../speak_document.js';

export class SsmlMicrosoft extends SsmlBase<
  VoiceMicrosoft,
  ConvertSsmlOptionsMicrosoft
> {
  readonly secondaryLocale?: string;

  constructor({
    secondaryLocale,
    ...rest
  }: {
    ssml?: string;
    ssmlChunks?: string[];
    rate: string;
    pitch: string;
    voice?: VoiceMicrosoft;
    voiceId?: string;
    options: ConvertSsmlOptionsMicrosoft;
    secondaryLocale?: string;
  }) {
    super(rest);
    this.secondaryLocale = secondaryLocale;
  }

  protected get allowedElements(): { [p: string]: string[] } {
    return this.options.allowedElements ?? {};
  }

  protected ssmlRootTemplate(ssml: string): string {
    return microsoftSpeakDocument(
      this.voice,
      this.voiceId,
      this.rate,
      this.pitch,
      ssml,
      this.secondaryLocale,
    );
  }
}
