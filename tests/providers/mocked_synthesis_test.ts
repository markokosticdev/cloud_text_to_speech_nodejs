import axios, { AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { AudioHandlerGoogle } from '../../src/google/convert/audio/audio_handler.js';
import { AudioResponseMapperGoogle } from '../../src/google/convert/audio/audio_response_mapper.js';
import { ConvertParamsGoogle } from '../../src/google/convert/convert_params.js';
import { ConvertProcessOptionsGoogle } from '../../src/google/convert/convert_process_options.js';
import { ApiKeyAuthenticationHeaderGoogle } from '../../src/google/auth/authentication_types.js';
import { VoiceGoogle } from '../../src/google/voices/voices_model.js';
import { VoiceLocale } from '../../src/common/locale/locale_model.js';
import { AudioHandlerMicrosoft } from '../../src/microsoft/convert/audio/audio_handler.js';
import { ConvertParamsMicrosoft } from '../../src/microsoft/convert/convert_params.js';
import { ConvertProcessOptionsMicrosoft } from '../../src/microsoft/convert/convert_process_options.js';
import { SubscriptionKeyAuthenticationHeaderMicrosoft } from '../../src/microsoft/auth/authentication_types.js';
import { ConfigMicrosoft } from '../../src/microsoft/common/config.js';
import { AudioSuccessGoogle } from '../../src/google/convert/audio/audio_responses.js';

function jsonBody(config: InternalAxiosRequestConfig): string {
  return typeof config.data === 'string' ? config.data : JSON.stringify(config.data);
}

describe('Mocked provider synthesis', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('Google reads audioContent JSON, sends languageCode, and joins chunks', async () => {
    const captured: InternalAxiosRequestConfig[] = [];
    const originalCreate = axios.create.bind(axios);
    jest.spyOn(axios, 'create').mockImplementation((config) =>
      originalCreate({
        ...config,
        adapter: (requestConfig: InternalAxiosRequestConfig) => {
          captured.push(requestConfig);
          const body = jsonBody(requestConfig);
          const bytes = body.includes('Beta') ? [5, 6] : [1, 2, 3];
          const response: AxiosResponse = {
            data: { audioContent: Buffer.from(bytes).toString('base64') },
            status: 200,
            statusText: 'OK',
            headers: {},
            config: requestConfig,
          };
          return Promise.resolve(response);
        },
      }),
    );

    const voice = new VoiceGoogle({
      engines: ['neural2'],
      code: 'en-US-Neural2-A',
      name: 'Neural2 A',
      nativeName: 'Neural2 A',
      gender: 'Female',
      locale: VoiceLocale.fromCode('en-US'),
    });
    const result = await new AudioHandlerGoogle().getAudio(
      new ConvertParamsGoogle({
        voice,
        textChunks: ['Alpha', 'Beta'],
        processOptions: new ConvertProcessOptionsGoogle({
          processAsync: false,
        }),
      }),
      new ApiKeyAuthenticationHeaderGoogle('test-google-key'),
    );

    expect(captured).toHaveLength(2);
    expect(captured[0].responseType).toBeUndefined();
    const first = JSON.parse(jsonBody(captured[0])) as {
      voice: { languageCode: string; name: string };
      input: { text: string };
      audioConfig: { audioEncoding: string };
    };
    expect(first.voice).toEqual({
      languageCode: 'en-US',
      name: 'en-US-Neural2-A',
    });
    expect(first.input.text).toBe('Alpha');
    expect(first.audioConfig.audioEncoding).toBe('MP3');
    expect(captured[0].headers.get('X-goog-api-key')).toBe('test-google-key');
    expect(Array.from(result.audio)).toEqual([1, 2, 3, 5, 6]);
  });

  test('Google derives languageCode from a voice id and accepts a JSON buffer', async () => {
    const captured: InternalAxiosRequestConfig[] = [];
    const originalCreate = axios.create.bind(axios);
    jest.spyOn(axios, 'create').mockImplementation((config) =>
      originalCreate({
        ...config,
        adapter: (requestConfig: InternalAxiosRequestConfig) => {
          captured.push(requestConfig);
          const payload = Buffer.from(
            JSON.stringify({
              audioContent: Buffer.from([9]).toString('base64'),
            }),
          );
          const response: AxiosResponse = {
            data: payload,
            status: 200,
            statusText: 'OK',
            headers: {},
            config: requestConfig,
          };
          return Promise.resolve(response);
        },
      }),
    );

    const result = await new AudioHandlerGoogle().getAudio(
      new ConvertParamsGoogle({
        voiceId: 'en-GB-Neural2-B',
        text: 'Hello',
        processOptions: new ConvertProcessOptionsGoogle({
          processAsync: false,
        }),
      }),
      new ApiKeyAuthenticationHeaderGoogle('test-google-key'),
    );

    const body = JSON.parse(jsonBody(captured[0])) as {
      voice: { languageCode: string; name: string };
    };
    expect(body.voice).toEqual({
      languageCode: 'en-GB',
      name: 'en-GB-Neural2-B',
    });
    expect(Array.from(result.audio)).toEqual([9]);

    const mapped = new AudioResponseMapperGoogle().map({
      data: { audioContent: Buffer.from([4, 5]).toString('base64') },
      status: 200,
      statusText: 'OK',
      headers: {},
      config: captured[0],
    });
    expect(mapped).toBeInstanceOf(AudioSuccessGoogle);
    expect(Array.from((mapped as AudioSuccessGoogle).audio)).toEqual([4, 5]);
  });

  test('Microsoft plain text is sent as SSML and binary audio is joined', async () => {
    ConfigMicrosoft.init({
      subscriptionKey: 'test-microsoft-key',
      region: 'eastus',
    });
    const captured: InternalAxiosRequestConfig[] = [];
    const originalCreate = axios.create.bind(axios);
    jest.spyOn(axios, 'create').mockImplementation((config) =>
      originalCreate({
        ...config,
        adapter: (requestConfig: InternalAxiosRequestConfig) => {
          captured.push(requestConfig);
          const body = String(requestConfig.data);
          const bytes = body.includes('Beta')
            ? Buffer.from([7, 8])
            : Buffer.from([3, 4]);
          const response: AxiosResponse = {
            data: bytes,
            status: 200,
            statusText: 'OK',
            headers: {},
            config: requestConfig,
          };
          return Promise.resolve(response);
        },
      }),
    );

    const result = await new AudioHandlerMicrosoft().getAudio(
      new ConvertParamsMicrosoft({
        voiceId: 'en-US-AriaNeural',
        textChunks: ['Alpha', 'Beta'],
        processOptions: new ConvertProcessOptionsMicrosoft({
          processAsync: false,
        }),
      }),
      new SubscriptionKeyAuthenticationHeaderMicrosoft('test-microsoft-key'),
    );

    expect(captured).toHaveLength(2);
    expect(String(captured[0].url)).toBe(
      'https://eastus.tts.speech.microsoft.com/cognitiveservices/v1',
    );
    expect(String(captured[0].data)).toContain('<speak');
    expect(String(captured[0].data)).toContain('xml:lang="en-US"');
    expect(String(captured[0].data)).toContain('name="en-US-AriaNeural"');
    expect(String(captured[0].data)).toContain('Alpha');
    expect(String(captured[1].data)).toContain('Beta');
    expect(captured[0].headers.get('Content-Type')).toBe('application/ssml+xml');
    expect(captured[0].headers.get('Ocp-Apim-Subscription-Key')).toBe(
      'test-microsoft-key',
    );
    expect(Array.from(result.audio)).toEqual([3, 4, 7, 8]);
  });
});
