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
import { resolveAmazonEngine } from './engine.js';
import { sampleRateForAmazon } from './audio_output_format.js';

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

    const chunks = ssml.processedSsmlChunks();
    prepareRequest(params, chunks, true);

    if (params.processOptions.processAsync) {
      return await AudioHandler.handleAsync<AudioSuccessAmazon>(
        chunks,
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
        chunks,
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
      requireAmazonTextLimit(ssml, true);
      const engine = resolveAmazonEngine({
        supported: params.voice?.engines,
        requested: params.engine,
        voiceCode: params.voice?.code ?? params.voiceId,
      });
      const sampleRate = sampleRateForAmazon(params.audioOptions.audioFormat);
      const body = {
        OutputFormat: params.audioOptions.audioFormat,
        Text: ssml,
        TextType: 'ssml',
        VoiceId: params.voice?.code ?? params.voiceId,
        ...(engine ? { Engine: engine } : {}),
        ...(sampleRate ? { SampleRate: sampleRate } : {}),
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

    const chunks = text.processedTextChunks();
    prepareRequest(params, chunks, false);

    if (params.processOptions.processAsync) {
      return await AudioHandler.handleAsync<AudioSuccessAmazon>(
        chunks,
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
        chunks,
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
      requireAmazonTextLimit(text, false);
      const engine = resolveAmazonEngine({
        supported: params.voice?.engines,
        requested: params.engine,
        voiceCode: params.voice?.code ?? params.voiceId,
      });
      const sampleRate = sampleRateForAmazon(params.audioOptions.audioFormat);
      const body = {
        OutputFormat: params.audioOptions.audioFormat,
        Text: text,
        TextType: 'text',
        VoiceId: params.voice?.code ?? params.voiceId,
        ...(engine ? { Engine: engine } : {}),
        ...(sampleRate ? { SampleRate: sampleRate } : {}),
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

function prepareRequest(
  params: ConvertParamsAmazon,
  chunks: string[],
  ssml: boolean,
): void {
  resolveAmazonEngine({
    supported: params.voice?.engines,
    requested: params.engine,
    voiceCode: params.voice?.code ?? params.voiceId,
  });
  for (const chunk of chunks) {
    requireAmazonTextLimit(chunk, ssml);
  }
}

const amazonTotalCharacterLimit = 6000;
const amazonBilledCharacterLimit = 3000;

function requireAmazonTextLimit(payload: string, ssml: boolean): void {
  if (payload.length > amazonTotalCharacterLimit) {
    throw new Error(
      'Amazon Polly accepts at most 6000 characters, with at most 3000 billed characters.',
    );
  }
  const billed = ssml ? payload.replace(/<[^>]*>/g, '').length : payload.length;
  if (billed > amazonBilledCharacterLimit) {
    throw new Error('Amazon Polly accepts at most 3000 billed characters.');
  }
}
