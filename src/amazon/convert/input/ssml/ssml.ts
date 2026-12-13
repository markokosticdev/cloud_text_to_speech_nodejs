import { ConvertSsmlOptionsAmazon } from '../../convert_ssml_options.js';
import { SsmlBase } from '../../../../common/convert/input/ssml/ssml_base.js';
import { prosodyWrap } from '../../../../common/convert/input/ssml/prosody_wrap.js';
import { VoiceAmazon } from '../../../voices/voices_model.js';

export class SsmlAmazon extends SsmlBase<
  VoiceAmazon,
  ConvertSsmlOptionsAmazon
> {
  protected get allowedElements(): { [p: string]: string[] } {
    return this.options.allowedElements ?? {};
  }

  protected ssmlRootTemplate(ssml: string): string {
    return `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis">
        ${prosodyWrap(this.rate, this.pitch, ssml)}
      </speak>`;
  }
}
