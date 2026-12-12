import { ConvertParamsUniversal } from './convert_params.js';
import { ConvertParamsGoogle } from '../../google/convert/convert_params.js';
import { VoiceGoogle } from '../../google/voices/voices_model.js';
import { ConvertParamsMicrosoft } from '../../microsoft/convert/convert_params.js';
import { VoiceMicrosoft } from '../../microsoft/voices/voices_model.js';
import { ConvertParamsAmazon } from '../../amazon/convert/convert_params.js';
import { VoiceAmazon } from '../../amazon/voices/voices_model.js';
import { ConvertAudioOptionsMicrosoft } from '../../microsoft/convert/convert_audio_options.js';
import { ConvertProcessOptionsMicrosoft } from '../../microsoft/convert/convert_process_options.js';
import { ConvertAudioOptionsGoogle } from '../../google/convert/convert_audio_options.js';
import { ConvertProcessOptionsGoogle } from '../../google/convert/convert_process_options.js';
import { ConvertAudioOptionsAmazon } from '../../amazon/convert/convert_audio_options.js';
import { ConvertProcessOptionsAmazon } from '../../amazon/convert/convert_process_options.js';

export class ConvertParamsMapper {
  static toGoogle(
    universalParams: ConvertParamsUniversal,
  ): ConvertParamsGoogle {
    return new ConvertParamsGoogle({
      voice: new VoiceGoogle({
        engines: universalParams.voice.engines,
        code: universalParams.voice.code,
        name: universalParams.voice.name,
        nativeName: universalParams.voice.nativeName,
        gender: universalParams.voice.gender,
        locale: universalParams.voice.locale,
      }),
      ssml: universalParams.ssml,
      ssmlChunks: universalParams.ssmlChunks,
      text: universalParams.text,
      textChunks: universalParams.textChunks,
      rate: universalParams.rate,
      pitch: universalParams.pitch,
      audioOptions: new ConvertAudioOptionsGoogle({
        audioFormat: audioMappers(universalParams).format.toGoogle(
          universalParams.audioOptions.audioFormat,
        ),
        audioStreamFormat: audioMappers(universalParams).stream.toGoogle(
          universalParams.audioOptions.audioStreamFormat,
        ),
      }),
      processOptions: new ConvertProcessOptionsGoogle({
        processAsync: universalParams.processOptions.processAsync,
        processLimit: universalParams.processOptions.processLimit,
        retryOptions: universalParams.processOptions.retryOptions,
        errorOptions: universalParams.processOptions.errorOptions,
        rateLimitOptions: universalParams.processOptions.rateLimitOptions,
        monitoringOptions: universalParams.processOptions.monitoringOptions,
      }),
      ssmlOptions: universalParams.ssmlOptions.google,
      textOptions: universalParams.textOptions.google,
      httpProxy: universalParams.httpProxy?.google,
    });
  }

  static toMicrosoft(
    universalParams: ConvertParamsUniversal,
  ): ConvertParamsMicrosoft {
    return new ConvertParamsMicrosoft({
      voice: new VoiceMicrosoft({
        engines: universalParams.voice.engines,
        code: universalParams.voice.code,
        name: universalParams.voice.name,
        nativeName: universalParams.voice.nativeName,
        gender: universalParams.voice.gender,
        locale: universalParams.voice.locale,
      }),
      ssml: universalParams.ssml,
      ssmlChunks: universalParams.ssmlChunks,
      text: universalParams.text,
      textChunks: universalParams.textChunks,
      rate: universalParams.rate,
      pitch: universalParams.pitch,
      audioOptions: new ConvertAudioOptionsMicrosoft({
        audioFormat: audioMappers(universalParams).format.toMicrosoft(
          universalParams.audioOptions.audioFormat,
        ),
        audioStreamFormat: audioMappers(universalParams).stream.toMicrosoft(
          universalParams.audioOptions.audioStreamFormat,
        ),
      }),
      processOptions: new ConvertProcessOptionsMicrosoft({
        processAsync: universalParams.processOptions.processAsync,
        processLimit: universalParams.processOptions.processLimit,
        retryOptions: universalParams.processOptions.retryOptions,
        errorOptions: universalParams.processOptions.errorOptions,
        rateLimitOptions: universalParams.processOptions.rateLimitOptions,
        monitoringOptions: universalParams.processOptions.monitoringOptions,
      }),
      ssmlOptions: universalParams.ssmlOptions.microsoft,
      textOptions: universalParams.textOptions.microsoft,
      httpProxy: universalParams.httpProxy?.microsoft,
    });
  }

  static toAmazon(
    universalParams: ConvertParamsUniversal,
  ): ConvertParamsAmazon {
    return new ConvertParamsAmazon({
      voice: new VoiceAmazon({
        engines: universalParams.voice.engines,
        code: universalParams.voice.code,
        name: universalParams.voice.name,
        nativeName: universalParams.voice.nativeName,
        gender: universalParams.voice.gender,
        locale: universalParams.voice.locale,
      }),
      ssml: universalParams.ssml,
      ssmlChunks: universalParams.ssmlChunks,
      text: universalParams.text,
      textChunks: universalParams.textChunks,
      rate: universalParams.rate,
      pitch: universalParams.pitch,
      audioOptions: new ConvertAudioOptionsAmazon({
        audioFormat: audioMappers(universalParams).format.toAmazon(
          universalParams.audioOptions.audioFormat,
        ),
        audioStreamFormat: audioMappers(universalParams).stream.toAmazon(
          universalParams.audioOptions.audioStreamFormat,
        ),
      }),
      processOptions: new ConvertProcessOptionsAmazon({
        processAsync: universalParams.processOptions.processAsync,
        processLimit: universalParams.processOptions.processLimit,
        retryOptions: universalParams.processOptions.retryOptions,
        errorOptions: universalParams.processOptions.errorOptions,
        rateLimitOptions: universalParams.processOptions.rateLimitOptions,
        monitoringOptions: universalParams.processOptions.monitoringOptions,
      }),
      ssmlOptions: universalParams.ssmlOptions.amazon,
      textOptions: universalParams.textOptions.amazon,
      httpProxy: universalParams.httpProxy?.amazon,
    });
  }
}

function audioMappers(params: ConvertParamsUniversal): {
  format: NonNullable<
    ConvertParamsUniversal['audioOptions']['audioFormatMapper']
  >;
  stream: NonNullable<
    ConvertParamsUniversal['audioOptions']['audioStreamFormatMapper']
  >;
} {
  const format = params.audioOptions.audioFormatMapper;
  const stream = params.audioOptions.audioStreamFormatMapper;
  if (!format || !stream) {
    throw new Error('Audio format mappers are required');
  }
  return { format, stream };
}
