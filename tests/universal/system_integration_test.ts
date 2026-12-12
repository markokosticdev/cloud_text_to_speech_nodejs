import { jest } from '@jest/globals';
import axios, { AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { TtsUniversal } from '../../src/universal/tts/tts.js';
import { TtsGoogle } from '../../src/google/tts/tts.js';
import { TtsMicrosoft } from '../../src/microsoft/tts/tts.js';
import { TtsAmazon } from '../../src/amazon/tts/tts.js';
import { TtsProviders } from '../../src/common/tts/tts_providers.js';
import { ConvertParamsGoogle } from '../../src/google/convert/convert_params.js';
import { ConvertProcessOptionsGoogle } from '../../src/google/convert/convert_process_options.js';
import { VoicesHandlerGoogle } from '../../src/google/voices/voices_handler.js';

const credentials = {
  googleParams: { apiKey: 'google-key-first' },
  microsoftParams: {
    subscriptionKey: 'microsoft-key',
    region: 'eastus',
  },
  amazonParams: {
    keyId: 'AKIATESTKEY00000001',
    accessKey: 'testSecretAccessKeyOne',
    region: 'us-east-1',
  },
  withLogs: false,
};

function resetInit(): void {
  TtsUniversal['_initDone'] = false;
  TtsGoogle['_initDone'] = false;
  TtsMicrosoft['_initDone'] = false;
  TtsAmazon['_initDone'] = false;
  VoicesHandlerGoogle.clearCache();
}

function init(provider: string, googleApiKey = 'google-key-first'): void {
  TtsUniversal.init({
    provider,
    ...credentials,
    googleParams: { apiKey: googleApiKey },
  });
}

describe('TtsUniversal initialization', () => {
  beforeEach(() => {
    resetInit();
  });

  afterEach(() => {
    resetInit();
    jest.restoreAllMocks();
  });

  test('rejects an unknown provider before marking the service ready', () => {
    expect(() => init('not-a-provider')).toThrow('Unknown provider: not-a-provider');
    expect(TtsUniversal.initDone).toBe(false);
  });

  test('rejects a provider whose own parameters are missing', () => {
    expect(() =>
      TtsUniversal.init({
        provider: TtsProviders.google,
        googleParams: undefined as never,
        microsoftParams: credentials.microsoftParams,
        amazonParams: credentials.amazonParams,
        withLogs: false,
      }),
    ).toThrow('Google initialization parameters are missing.');
    expect(TtsUniversal.initDone).toBe(false);
  });

  test('keeps the first provider credentials when init runs again', async () => {
    init(TtsProviders.google, 'google-key-first');
    init(TtsProviders.google, 'google-key-second');

    const captured: InternalAxiosRequestConfig[] = [];
    const originalCreate = axios.create.bind(axios);
    jest.spyOn(axios, 'create').mockImplementation((config) =>
      originalCreate({
        ...config,
        adapter: (requestConfig: InternalAxiosRequestConfig) => {
          captured.push(requestConfig);
          const response: AxiosResponse = {
            data: { audioContent: Buffer.from([1]).toString('base64') },
            status: 200,
            statusText: 'OK',
            headers: {},
            config: requestConfig,
          };
          return Promise.resolve(response);
        },
      }),
    );

    const audio = await TtsGoogle.convertTts(
      new ConvertParamsGoogle({
        voiceId: 'en-US-Neural2-A',
        text: 'Hello',
        processOptions: new ConvertProcessOptionsGoogle({
          processAsync: false,
        }),
      }),
    );

    expect(captured[0].headers.get('X-goog-api-key')).toBe('google-key-first');
    expect(Array.from(audio.audio)).toEqual([1]);
  });

  test('setProvider chooses which voice catalog is requested', async () => {
    init(TtsProviders.google);
    const captured: InternalAxiosRequestConfig[] = [];
    const originalCreate = axios.create.bind(axios);
    jest.spyOn(axios, 'create').mockImplementation((config) =>
      originalCreate({
        ...config,
        adapter: (requestConfig: InternalAxiosRequestConfig) => {
          captured.push(requestConfig);
          const url = String(requestConfig.url);
          const data = url.includes('polly')
            ? {
                Voices: [
                  {
                    Id: 'Joanna',
                    Name: 'Joanna',
                    Gender: 'Female',
                    LanguageCode: 'en-US',
                    SupportedEngines: ['neural'],
                  },
                ],
              }
            : {
                voices: [
                  {
                    name: 'en-US-Neural2-A',
                    ssmlGender: 'FEMALE',
                    languageCodes: ['en-US'],
                    naturalSampleRateHertz: 24000,
                  },
                ],
              };
          const response: AxiosResponse = {
            data,
            status: 200,
            statusText: 'OK',
            headers: {},
            config: requestConfig,
          };
          return Promise.resolve(response);
        },
      }),
    );

    TtsUniversal.setProvider(TtsProviders.amazon);
    const amazonVoices = await TtsUniversal.getVoices();
    expect(String(captured[0].url)).toBe(
      'https://polly.us-east-1.amazonaws.com/v1/voices',
    );
    expect(amazonVoices.voices.map((voice) => voice.code)).toEqual(['Joanna']);

    TtsUniversal.setProvider(TtsProviders.google);
    const googleVoices = await TtsUniversal.getVoices();
    expect(String(captured[1].url)).toBe(
      'https://texttospeech.googleapis.com/v1/voices',
    );
    expect(captured[1].headers.get('X-goog-api-key')).toBe('google-key-first');
    expect(googleVoices.voices.map((voice) => voice.code)).toEqual([
      'en-US-Neural2-A',
    ]);
    expect(googleVoices.voices[0].gender).toBe('Female');
  });
});
