import { AudioSuccessAmazon } from './audio_responses.js';
import axios, { AxiosInstance } from 'axios';
import { AudioResponseMapperAmazon } from './audio_response_mapper.js';
import { SsmlAmazon } from '../input/ssml/ssml.js';
import { EndpointsAmazon } from '../../common/constants.js';
import { AudioClientAmazon } from './audio_client.js';
import { HttpResponseBase } from '../../../common/http/http_response_base.js';
import { ConvertParamsAmazon } from '../convert_params.js';
import { AudioHandler } from '../../../common/convert/audio/audio_handler.js';
import { AudioJoiner } from '../../../common/convert/audio/audio_joiner.js';
import { TextAmazon } from '../input/text/text.js';
import { VoiceAmazon } from '../../voices/voices_model.js';

const POLLY_PREFERRED_ENGINES = ['neural', 'long-form', 'generative'] as const;

function pollyEngine(voice: VoiceAmazon | undefined): string | undefined {
  const engines = (voice?.engines ?? []).map((engine) => engine.toLowerCase());
  if (engines.length === 0 || engines.includes('standard')) {
    return undefined;
  }
  return (
    POLLY_PREFERRED_ENGINES.find((engine) => engines.includes(engine)) ??
    engines[0]
  );
}

export class AudioHandlerAmazon {
  async getAudio(params: ConvertParamsAmazon): Promise<AudioSuccessAmazon> {
    const client: AxiosInstance = axios.create();
    const audioClient: AudioClientAmazon = new AudioClientAmazon(client);
    const mapper: AudioResponseMapperAmazon = new AudioResponseMapperAmazon();

    let audioSuccesses: AudioSuccessAmazon[];

    if (params.ssml || params.ssmlChunks) {
      audioSuccesses = await this.processFromSsml(params, audioClient, mapper);
    } else {
      audioSuccesses = await this.processFromText(params, audioClient, mapper);
    }

    const audios = audioSuccesses.map((item) => item.audio);

    return new AudioSuccessAmazon(AudioJoiner.join(audios));
  }

  private async processFromSsml(
    params: ConvertParamsAmazon,
    audioClient: AudioClientAmazon,
    mapper: AudioResponseMapperAmazon,
  ): Promise<AudioSuccessAmazon[]> {
    const ssml = new SsmlAmazon({
      ssml: params.ssml,
      ssmlChunks: params.ssmlChunks,
      rate: params.rate,
      pitch: params.pitch,
      voice: params.voice,
      voiceId: params.voiceId,
      options: params.ssmlOptions,
    });

    if (params.processOptions.processAsync) {
      return await AudioHandler.handleAsync<AudioSuccessAmazon>(
        ssml.processedSsmlChunks(),
        async (batch) => {
          return await this.processItemFromSsml(
            params,
            batch,
            audioClient,
            mapper,
          );
        },
        params.processOptions.processLimit,
      );
    } else {
      return await AudioHandler.handleSync<AudioSuccessAmazon>(
        ssml.processedSsmlChunks(),
        async (batch) => {
          return await this.processItemFromSsml(
            params,
            batch,
            audioClient,
            mapper,
          );
        },
      );
    }
  }

  private async processItemFromSsml(
    params: ConvertParamsAmazon,
    ssml: string,
    audioClient: AudioClientAmazon,
    mapper: AudioResponseMapperAmazon,
  ): Promise<AudioSuccessAmazon> {
    try {
      const engine = pollyEngine(params.voice);
      const body = {
        OutputFormat: params.audioOptions.audioFormat,
        Text: ssml,
        TextType: 'ssml',
        VoiceId: params.voice?.code ?? params.voiceId,
        ...(engine ? { Engine: engine } : {}),
      };

      const bodyJson = JSON.stringify(body);

      const httpProxy = params.httpProxy?.();

      const response = await audioClient.send({
        url: httpProxy?.url ?? EndpointsAmazon.tts,
        ...(httpProxy?.headers && { headers: httpProxy.headers }),
        ...(httpProxy?.params && { params: httpProxy.params }),
        data: bodyJson,
        method: 'POST',
        responseType: 'arraybuffer',
      });

      const audioResponse: HttpResponseBase = mapper.map(response);

      if (audioResponse instanceof AudioSuccessAmazon) {
        return audioResponse;
      } else {
        throw audioResponse;
      }
    } catch (e) {
      throw e;
    }
  }

  private async processFromText(
    params: ConvertParamsAmazon,
    audioClient: AudioClientAmazon,
    mapper: AudioResponseMapperAmazon,
  ): Promise<AudioSuccessAmazon[]> {
    const text = new TextAmazon({
      text: params.text,
      textChunks: params.textChunks,
      rate: params.rate,
      pitch: params.pitch,
      voice: params.voice,
      voiceId: params.voiceId,
      options: params.textOptions,
    });

    if (params.processOptions.processAsync) {
      return await AudioHandler.handleAsync<AudioSuccessAmazon>(
        text.processedTextChunks(),
        async (batch) => {
          return await this.processItemFromText(
            params,
            batch,
            audioClient,
            mapper,
          );
        },
        params.processOptions.processLimit,
      );
    } else {
      return await AudioHandler.handleSync<AudioSuccessAmazon>(
        text.processedTextChunks(),
        async (batch) => {
          return await this.processItemFromText(
            params,
            batch,
            audioClient,
            mapper,
          );
        },
      );
    }
  }

  private async processItemFromText(
    params: ConvertParamsAmazon,
    text: string,
    audioClient: AudioClientAmazon,
    mapper: AudioResponseMapperAmazon,
  ): Promise<AudioSuccessAmazon> {
    try {
      const engine = pollyEngine(params.voice);
      const body = {
        OutputFormat: params.audioOptions.audioFormat,
        Text: text,
        TextType: 'text',
        VoiceId: params.voice?.code ?? params.voiceId,
        ...(engine ? { Engine: engine } : {}),
      };

      const bodyJson = JSON.stringify(body);

      const httpProxy = params.httpProxy?.();

      const response = await audioClient.send({
        url: httpProxy?.url ?? EndpointsAmazon.tts,
        ...(httpProxy?.headers && { headers: httpProxy.headers }),
        ...(httpProxy?.params && { params: httpProxy.params }),
        data: bodyJson,
        method: 'POST',
        responseType: 'arraybuffer',
      });

      const audioResponse: HttpResponseBase = mapper.map(response);

      if (audioResponse instanceof AudioSuccessAmazon) {
        return audioResponse;
      } else {
        throw audioResponse;
      }
    } catch (e) {
      throw e;
    }
  }
}
