import { jest } from '@jest/globals';
import axios, { AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { VoicesHandlerGoogle } from '../../src/google/voices/voices_handler.js';
import { VoicesParamsGoogle } from '../../src/google/voices/voices_params.js';
import { ApiKeyAuthenticationHeaderGoogle } from '../../src/google/auth/authentication_types.js';
import { VoicesFailedUnauthorizedGoogle } from '../../src/google/voices/voices_responses.js';
import { VoicesHandlerMicrosoft } from '../../src/microsoft/voices/voices_handler.js';
import { VoicesParamsMicrosoft } from '../../src/microsoft/voices/voices_params.js';
import { SubscriptionKeyAuthenticationHeaderMicrosoft } from '../../src/microsoft/auth/authentication_types.js';
import { ConfigMicrosoft } from '../../src/microsoft/common/config.js';
import { VoicesHandlerAmazon } from '../../src/amazon/voices/voices_handler.js';
import { VoicesParamsAmazon } from '../../src/amazon/voices/voices_params.js';
import { ConfigAmazon } from '../../src/amazon/common/config.js';
import { VoicesFailedUnauthorizedAmazon } from '../../src/amazon/voices/voices_responses.js';

function mockCreate(
  dataFor: (config: InternalAxiosRequestConfig) => unknown,
  status = 200,
): InternalAxiosRequestConfig[] {
  const captured: InternalAxiosRequestConfig[] = [];
  const originalCreate = axios.create.bind(axios);
  jest.spyOn(axios, 'create').mockImplementation((config) =>
    originalCreate({
      ...config,
      adapter: (requestConfig: InternalAxiosRequestConfig) => {
        captured.push(requestConfig);
        const response: AxiosResponse = {
          data: dataFor(requestConfig),
          status,
          statusText: status === 200 ? 'OK' : 'error',
          headers: {},
          config: requestConfig,
        };
        return Promise.resolve(response);
      },
    }),
  );
  return captured;
}

describe('Mocked voice catalogs', () => {
  beforeEach(() => {
    VoicesHandlerGoogle.clearCache();
  });

  afterEach(() => {
    VoicesHandlerGoogle.clearCache();
    jest.restoreAllMocks();
  });

  test('Google drops duplicate voice codes and serves the next request from cache', async () => {
    const captured = mockCreate(() => ({
      voices: [
        {
          name: 'en-US-Neural2-A',
          ssmlGender: 'FEMALE',
          languageCodes: ['en-US'],
          naturalSampleRateHertz: 24000,
        },
        {
          name: 'en-US-Neural2-A',
          ssmlGender: 'FEMALE',
          languageCodes: ['en-US'],
          naturalSampleRateHertz: 24000,
        },
        {
          name: 'en-GB-Standard-B',
          ssmlGender: 'MALE',
          languageCodes: ['en-GB'],
          naturalSampleRateHertz: 24000,
        },
      ],
    }));

    const handler = new VoicesHandlerGoogle();
    const params = new VoicesParamsGoogle();
    const header = new ApiKeyAuthenticationHeaderGoogle('test-google-key');
    const first = await handler.getVoices(params, header);
    const second = await handler.getVoices(params, header);

    expect(captured).toHaveLength(1);
    expect(String(captured[0].url)).toBe(
      'https://texttospeech.googleapis.com/v1/voices',
    );
    expect(captured[0].headers.get('X-goog-api-key')).toBe('test-google-key');
    const byCode = new Map(first.voices.map((voice) => [voice.code, voice]));
    expect([...byCode.keys()].sort()).toEqual([
      'en-GB-Standard-B',
      'en-US-Neural2-A',
    ]);
    expect(byCode.get('en-GB-Standard-B')?.gender).toBe('Male');
    expect(byCode.get('en-US-Neural2-A')?.gender).toBe('Female');
    expect(byCode.get('en-US-Neural2-A')?.engines).toEqual(['neural2']);
    expect(second.voices).toBe(first.voices);
  });

  test('Google voice lookup throws the unauthorized response', async () => {
    mockCreate(() => ({}), 401);
    await expect(
      new VoicesHandlerGoogle().getVoices(
        new VoicesParamsGoogle(),
        new ApiKeyAuthenticationHeaderGoogle('test-google-key'),
      ),
    ).rejects.toBeInstanceOf(VoicesFailedUnauthorizedGoogle);
  });

  test('Microsoft reads the voice list array for the configured region', async () => {
    ConfigMicrosoft.init({
      subscriptionKey: 'test-microsoft-key',
      region: 'westeurope',
    });
    const captured = mockCreate(() => [
      {
        ShortName: 'en-US-AriaNeural',
        DisplayName: 'Aria',
        LocalName: 'Aria',
        Gender: 'Female',
        Locale: 'en-US',
        VoiceType: 'Neural',
        Status: 'GA',
      },
    ]);

    const voices = await new VoicesHandlerMicrosoft().getVoices(
      new VoicesParamsMicrosoft(),
      new SubscriptionKeyAuthenticationHeaderMicrosoft('test-microsoft-key'),
    );

    expect(String(captured[0].url)).toBe(
      'https://westeurope.tts.speech.microsoft.com/cognitiveservices/voices/list',
    );
    expect(captured[0].headers.get('Ocp-Apim-Subscription-Key')).toBe(
      'test-microsoft-key',
    );
    expect(voices.voices[0].code).toBe('en-US-AriaNeural');
    expect(voices.voices[0].name).toBe('Aria');
    expect(voices.voices[0].engines).toEqual(['neural']);
    expect(voices.voices[0].locale.code).toBe('en-US');
  });

  test('Amazon reads the Voices array and a 401 is not treated as a catalog', async () => {
    ConfigAmazon.init({
      keyId: 'AKIATESTKEY00000001',
      accessKey: 'testSecretAccessKeyOne',
      region: 'eu-west-1',
    });
    const captured = mockCreate(() => ({
      Voices: [
        {
          Id: 'Amy',
          Name: 'Amy',
          Gender: 'Female',
          LanguageCode: 'en-GB',
          SupportedEngines: ['neural', 'standard'],
        },
      ],
    }));

    const voices = await new VoicesHandlerAmazon().getVoices(
      new VoicesParamsAmazon(),
    );
    expect(String(captured[0].url)).toBe(
      'https://polly.eu-west-1.amazonaws.com/v1/voices',
    );
    expect(String(captured[0].headers.get('Authorization'))).toContain(
      'Credential=AKIATESTKEY00000001/',
    );
    expect(voices.voices[0].code).toBe('Amy');
    expect(voices.voices[0].engines).toEqual(['neural', 'standard']);
    expect(voices.voices[0].locale.code).toBe('en-GB');

    jest.restoreAllMocks();
    mockCreate(() => ({ message: 'no' }), 401);
    await expect(
      new VoicesHandlerAmazon().getVoices(new VoicesParamsAmazon()),
    ).rejects.toBeInstanceOf(VoicesFailedUnauthorizedAmazon);
  });
});
