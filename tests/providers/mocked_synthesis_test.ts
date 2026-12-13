import { jest } from '@jest/globals';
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
import {
  AudioFailedBadRequestGoogle,
  AudioFailedTooManyRequestGoogle,
  AudioFailedUnauthorizedGoogle,
  AudioFailedUnknownErrorGoogle,
  AudioSuccessGoogle,
} from '../../src/google/convert/audio/audio_responses.js';
import { AudioHandlerAmazon } from '../../src/amazon/convert/audio/audio_handler.js';
import { ConvertParamsAmazon } from '../../src/amazon/convert/convert_params.js';
import { ConvertProcessOptionsAmazon } from '../../src/amazon/convert/convert_process_options.js';
import { ConfigAmazon } from '../../src/amazon/common/config.js';
import { AudioResponseMapperAmazon } from '../../src/amazon/convert/audio/audio_response_mapper.js';
import { AudioFailedUnauthorizedAmazon } from '../../src/amazon/convert/audio/audio_responses.js';
import { AudioResponseMapperMicrosoft } from '../../src/microsoft/convert/audio/audio_response_mapper.js';
import { AudioFailedUnauthorizedMicrosoft } from '../../src/microsoft/convert/audio/audio_responses.js';
import { AudioOutputFormatGoogle } from '../../src/google/convert/audio/audio_output_format.js';
import { ConvertAudioOptionsGoogle } from '../../src/google/convert/convert_audio_options.js';
import { AudioOutputFormatMicrosoft } from '../../src/microsoft/convert/audio/audio_output_format.js';
import { ConvertAudioOptionsMicrosoft } from '../../src/microsoft/convert/convert_audio_options.js';
import { AudioOutputFormatAmazon } from '../../src/amazon/convert/audio/audio_output_format.js';
import { ConvertAudioOptionsAmazon } from '../../src/amazon/convert/convert_audio_options.js';
import { VoiceAmazon } from '../../src/amazon/voices/voices_model.js';
import { VoiceMicrosoft } from '../../src/microsoft/voices/voices_model.js';
import { AudioOutputFormatMapperUniversal } from '../../src/universal/convert/audio/audio_output_format_mapper.js';
import { AudioOutputFormatUniversal } from '../../src/universal/convert/audio/audio_output_format.js';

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
    expect(captured[0].headers.get('X-Microsoft-OutputFormat')).toBe(
      'audio-16khz-32kbitrate-mono-mp3',
    );
    expect(captured[0].headers.get('User-Agent')).toBe('cloud_text_to_speech');
    expect(String(captured[0].data)).not.toContain('rate="default"');
    expect(Array.from(result.audio)).toEqual([3, 4, 7, 8]);
  });

  test('Google SSML is wrapped and sent as input.ssml', async () => {
    const captured: InternalAxiosRequestConfig[] = [];
    const originalCreate = axios.create.bind(axios);
    jest.spyOn(axios, 'create').mockImplementation((config) =>
      originalCreate({
        ...config,
        adapter: (requestConfig: InternalAxiosRequestConfig) => {
          captured.push(requestConfig);
          const response: AxiosResponse = {
            data: { audioContent: Buffer.from([2]).toString('base64') },
            status: 200,
            statusText: 'OK',
            headers: {},
            config: requestConfig,
          };
          return Promise.resolve(response);
        },
      }),
    );

    await new AudioHandlerGoogle().getAudio(
      new ConvertParamsGoogle({
        voiceId: 'en-US-Neural2-A',
        ssml: '<speak>Hello</speak>',
        processOptions: new ConvertProcessOptionsGoogle({
          processAsync: false,
        }),
      }),
      new ApiKeyAuthenticationHeaderGoogle('test-google-key'),
    );

    const body = JSON.parse(jsonBody(captured[0])) as {
      input: { text?: string; ssml?: string };
    };
    expect(body.input.text).toBeUndefined();
    expect(body.input.ssml).toContain('Hello');
    expect(body.input.ssml).not.toContain('<prosody');
    expect(String(captured[0].url)).toBe(
      'https://texttospeech.googleapis.com/v1/text:synthesize',
    );
  });

  test('Google reports a missing audio payload and maps error statuses', async () => {
    const originalCreate = axios.create.bind(axios);
    jest.spyOn(axios, 'create').mockImplementation((config) =>
      originalCreate({
        ...config,
        adapter: (requestConfig: InternalAxiosRequestConfig) => {
          const response: AxiosResponse = {
            data: {},
            status: 200,
            statusText: 'OK',
            headers: {},
            config: requestConfig,
          };
          return Promise.resolve(response);
        },
      }),
    );

    await expect(
      new AudioHandlerGoogle().getAudio(
        new ConvertParamsGoogle({
          voiceId: 'en-US-Neural2-A',
          text: 'Hello',
          processOptions: new ConvertProcessOptionsGoogle({
            processAsync: false,
            errorOptions: { throwOnFirstError: true },
          }),
        }),
        new ApiKeyAuthenticationHeaderGoogle('test-google-key'),
      ),
    ).rejects.toThrow('did not include audioContent');

    const mapper = new AudioResponseMapperGoogle();
    const empty = {
      data: {},
      statusText: 'nope',
      headers: {},
      config: {} as InternalAxiosRequestConfig,
    };
    expect(mapper.map({ ...empty, status: 401 })).toBeInstanceOf(
      AudioFailedUnauthorizedGoogle,
    );
    expect(mapper.map({ ...empty, status: 400 }).code).toBe(400);
    expect(mapper.map({ ...empty, status: 400 })).toBeInstanceOf(
      AudioFailedBadRequestGoogle,
    );
    expect(mapper.map({ ...empty, status: 429 })).toBeInstanceOf(
      AudioFailedTooManyRequestGoogle,
    );
    expect(mapper.map({ ...empty, status: 418 }).code).toBe(418);
    expect(mapper.map({ ...empty, status: 418 })).toBeInstanceOf(
      AudioFailedUnknownErrorGoogle,
    );
  });

  test('Microsoft SSML stays inside the speak document', async () => {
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
          const response: AxiosResponse = {
            data: Buffer.from([1]),
            status: 200,
            statusText: 'OK',
            headers: {},
            config: requestConfig,
          };
          return Promise.resolve(response);
        },
      }),
    );

    await new AudioHandlerMicrosoft().getAudio(
      new ConvertParamsMicrosoft({
        voiceId: 'en-GB-LibbyNeural',
        ssml: '<speak><emphasis level="moderate">Hello</emphasis></speak>',
        processOptions: new ConvertProcessOptionsMicrosoft({
          processAsync: false,
        }),
      }),
      new SubscriptionKeyAuthenticationHeaderMicrosoft('test-microsoft-key'),
    );

    const document = String(captured[0].data);
    expect(document).toContain('name="en-GB-LibbyNeural"');
    expect(document).toContain('xml:lang="en-GB"');
    expect(document).toContain('Hello');
    expect(document).toContain('<emphasis');
  });

  test('Amazon plain text stays text and SSML is wrapped', async () => {
    ConfigAmazon.init({
      keyId: 'AKIATESTKEY00000001',
      accessKey: 'testSecretAccessKeyOne',
      region: 'us-east-1',
    });
    const captured: InternalAxiosRequestConfig[] = [];
    const originalCreate = axios.create.bind(axios);
    jest.spyOn(axios, 'create').mockImplementation((config) =>
      originalCreate({
        ...config,
        adapter: (requestConfig: InternalAxiosRequestConfig) => {
          captured.push(requestConfig);
          const response: AxiosResponse = {
            data: new Uint8Array([4, 5]).buffer,
            status: 200,
            statusText: 'OK',
            headers: {},
            config: requestConfig,
          };
          return Promise.resolve(response);
        },
      }),
    );

    const spoken = await new AudioHandlerAmazon().getAudio(
      new ConvertParamsAmazon({
        voiceId: 'Joanna',
        text: 'Hello',
        processOptions: new ConvertProcessOptionsAmazon({
          processAsync: false,
        }),
      }),
    );
    const textBody = JSON.parse(jsonBody(captured[0])) as {
      Text: string;
      TextType: string;
      VoiceId: string;
      OutputFormat: string;
    };
    expect(textBody).toEqual({
      Text: 'Hello',
      TextType: 'text',
      VoiceId: 'Joanna',
      OutputFormat: 'mp3',
    });
    expect(String(captured[0].url)).toBe(
      'https://polly.us-east-1.amazonaws.com/v1/speech',
    );
    expect(Array.from(spoken.audio)).toEqual([4, 5]);

    await new AudioHandlerAmazon().getAudio(
      new ConvertParamsAmazon({
        voiceId: 'Joanna',
        ssml: '<speak>Hello</speak>',
        processOptions: new ConvertProcessOptionsAmazon({
          processAsync: false,
        }),
      }),
    );
    const ssmlBody = JSON.parse(jsonBody(captured[1])) as {
      Text: string;
      TextType: string;
    };
    expect(ssmlBody.TextType).toBe('ssml');
    expect(ssmlBody.Text).not.toContain('<prosody');
    expect(ssmlBody.Text).toContain('Hello');
    expect(textBody).not.toHaveProperty('Engine');
  });

  test('Microsoft and Amazon map unauthorized audio responses', () => {
    const response = {
      data: new ArrayBuffer(0),
      status: 401,
      statusText: 'Unauthorized',
      headers: {},
      config: {} as InternalAxiosRequestConfig,
    };
    expect(new AudioResponseMapperMicrosoft().map(response)).toBeInstanceOf(
      AudioFailedUnauthorizedMicrosoft,
    );
    expect(new AudioResponseMapperAmazon().map(response)).toBeInstanceOf(
      AudioFailedUnauthorizedAmazon,
    );
    expect(new AudioResponseMapperAmazon().map(response).code).toBe(401);
  });

  test('Google sends MULAW and splits plain text on UTF-8 bytes', async () => {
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

    await new AudioHandlerGoogle().getAudio(
      new ConvertParamsGoogle({
        voiceId: 'en-US-Neural2-A',
        rate: 'slow',
        pitch: '-2st',
        ssml: '<speak>Hello</speak>',
        processOptions: new ConvertProcessOptionsGoogle({
          processAsync: false,
        }),
        audioOptions: new ConvertAudioOptionsGoogle({
          audioFormat: AudioOutputFormatGoogle.mulaw,
        }),
      }),
      new ApiKeyAuthenticationHeaderGoogle('test-google-key'),
    );

    const spoken = JSON.parse(jsonBody(captured[0])) as {
      input: { ssml: string };
      audioConfig: { audioEncoding: string };
    };
    expect(spoken.audioConfig.audioEncoding).toBe('MULAW');
    expect(spoken.input.ssml).toContain('rate="slow"');
    expect(spoken.input.ssml).toContain('pitch="-2st"');
    expect(AudioOutputFormatGoogle.mulaw).toBe('MULAW');

    captured.length = 0;
    const multibyte = 'あ'.repeat(2000);
    await new AudioHandlerGoogle().getAudio(
      new ConvertParamsGoogle({
        voiceId: 'ja-JP-Neural2-B',
        text: multibyte,
        processOptions: new ConvertProcessOptionsGoogle({
          processAsync: false,
        }),
      }),
      new ApiKeyAuthenticationHeaderGoogle('test-google-key'),
    );

    expect(captured.length).toBeGreaterThan(1);
    const pieces = captured.map((request) => {
      const body = JSON.parse(jsonBody(request)) as { input: { text: string } };
      expect(Buffer.byteLength(body.input.text)).toBeLessThanOrEqual(5000);
      return body.input.text;
    });
    expect(pieces.join('')).toBe(multibyte);
  });

  test('Microsoft riff output format uses the documented name', async () => {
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
          const response: AxiosResponse = {
            data: Buffer.from([1]),
            status: 200,
            statusText: 'OK',
            headers: {},
            config: requestConfig,
          };
          return Promise.resolve(response);
        },
      }),
    );

    await new AudioHandlerMicrosoft().getAudio(
      new ConvertParamsMicrosoft({
        voiceId: 'en-US-AriaNeural',
        text: 'Hello',
        rate: 'fast',
        audioOptions: new ConvertAudioOptionsMicrosoft({
          // The constant is deprecated; the wire value must stay the documented name.
          // eslint-disable-next-line @typescript-eslint/no-deprecated
          audioFormat: AudioOutputFormatMicrosoft.riff24Khz16BitMonoPcm,
        }),
        processOptions: new ConvertProcessOptionsMicrosoft({
          processAsync: false,
        }),
      }),
      new SubscriptionKeyAuthenticationHeaderMicrosoft('test-microsoft-key'),
    );

    expect(captured[0].headers.get('X-Microsoft-OutputFormat')).toBe(
      'riff-24khz-16bit-mono-pcm',
    );
    expect(String(captured[0].data)).toContain('rate="fast"');
    expect(
      // eslint-disable-next-line @typescript-eslint/no-deprecated
      AudioOutputFormatMicrosoft.riff16Khz16BitMonopcm,
    ).toBe('riff-16khz-16bit-mono-pcm');
    expect(
      // eslint-disable-next-line @typescript-eslint/no-deprecated
      AudioOutputFormatMicrosoft.riff48Khz16BitMonoPcm,
    ).toBe('riff-48khz-16bit-mono-pcm');
  });

  test('Amazon sends a non-standard engine and current audio formats', async () => {
    ConfigAmazon.init({
      keyId: 'AKIATESTKEY00000001',
      accessKey: 'testSecretAccessKeyOne',
      region: 'us-east-1',
    });
    const captured: InternalAxiosRequestConfig[] = [];
    const originalCreate = axios.create.bind(axios);
    jest.spyOn(axios, 'create').mockImplementation((config) =>
      originalCreate({
        ...config,
        adapter: (requestConfig: InternalAxiosRequestConfig) => {
          captured.push(requestConfig);
          const response: AxiosResponse = {
            data: Buffer.from([1]),
            status: 200,
            statusText: 'OK',
            headers: {},
            config: requestConfig,
          };
          return Promise.resolve(response);
        },
      }),
    );

    const neural = new VoiceAmazon({
      engines: ['long-form', 'neural'],
      code: 'Joanna',
      name: 'Joanna',
      nativeName: 'Joanna',
      gender: 'Female',
      locale: VoiceLocale.fromCode('en-US'),
    });
    await new AudioHandlerAmazon().getAudio(
      new ConvertParamsAmazon({
        voice: neural,
        rate: 'x-fast',
        ssml: '<speak>Hello</speak>',
        audioOptions: new ConvertAudioOptionsAmazon({
          audioFormat: AudioOutputFormatAmazon.oggOpus,
        }),
        processOptions: new ConvertProcessOptionsAmazon({
          processAsync: false,
        }),
      }),
    );
    const neuralBody = JSON.parse(jsonBody(captured[0])) as {
      Engine?: string;
      OutputFormat: string;
      SampleRate?: string;
      Text: string;
      TextType: string;
    };
    expect(neuralBody.Engine).toBe('neural');
    expect(neuralBody.OutputFormat).toBe('ogg_opus');
    expect(neuralBody.SampleRate).toBe('48000');
    expect(neuralBody.TextType).toBe('ssml');
    expect(neuralBody.Text).toContain('rate="x-fast"');

    const standard = new VoiceAmazon({
      engines: ['standard', 'neural'],
      code: 'Joanna',
      name: 'Joanna',
      nativeName: 'Joanna',
      gender: 'Female',
      locale: VoiceLocale.fromCode('en-US'),
    });
    await new AudioHandlerAmazon().getAudio(
      new ConvertParamsAmazon({
        voice: standard,
        text: 'Hello',
        audioOptions: new ConvertAudioOptionsAmazon({
          audioFormat: AudioOutputFormatAmazon.mulaw,
        }),
        processOptions: new ConvertProcessOptionsAmazon({
          processAsync: false,
        }),
      }),
    );
    const standardBody = JSON.parse(jsonBody(captured[1])) as {
      Engine?: string;
      OutputFormat: string;
      SampleRate?: string;
    };
    expect(standardBody.OutputFormat).toBe('mulaw');
    expect(standardBody.SampleRate).toBe('8000');
    expect(standardBody.Engine).toBeUndefined();
    expect(AudioOutputFormatAmazon.alaw).toBe('alaw');
    expect(
      AudioOutputFormatMapperUniversal.defaultToAmazon(
        AudioOutputFormatUniversal.mulaw,
      ),
    ).toBe(AudioOutputFormatAmazon.mulaw);
  });

  test('Amazon sends an explicit engine and rejects oversized input', async () => {
    ConfigAmazon.init({
      keyId: 'AKIATESTKEY00000001',
      accessKey: 'testSecretAccessKeyOne',
      region: 'us-east-1',
    });
    const captured: InternalAxiosRequestConfig[] = [];
    const originalCreate = axios.create.bind(axios);
    jest.spyOn(axios, 'create').mockImplementation((config) =>
      originalCreate({
        ...config,
        adapter: (requestConfig: InternalAxiosRequestConfig) => {
          captured.push(requestConfig);
          const response: AxiosResponse = {
            data: Buffer.from([1]),
            status: 200,
            statusText: 'OK',
            headers: {},
            config: requestConfig,
          };
          return Promise.resolve(response);
        },
      }),
    );
    const voice = new VoiceAmazon({
      engines: ['standard', 'generative'],
      code: 'Joanna',
      name: 'Joanna',
      nativeName: 'Joanna',
      gender: 'Female',
      locale: VoiceLocale.fromCode('en-US'),
    });
    await new AudioHandlerAmazon().getAudio(
      new ConvertParamsAmazon({
        voice,
        text: 'Hello',
        engine: 'generative',
        processOptions: new ConvertProcessOptionsAmazon({
          processAsync: false,
        }),
      }),
    );
    const body = JSON.parse(jsonBody(captured[0])) as { Engine?: string };
    expect(body.Engine).toBe('generative');
    await expect(
      new AudioHandlerAmazon().getAudio(
        new ConvertParamsAmazon({
          voice,
          textChunks: ['a'.repeat(3001)],
          processOptions: new ConvertProcessOptionsAmazon({
            processAsync: false,
          }),
        }),
      ),
    ).rejects.toThrow(/3000 billed characters/);
    await expect(
      new AudioHandlerAmazon().getAudio(
        new ConvertParamsAmazon({
          voice,
          text: 'Hello',
          engine: 'neural',
          processOptions: new ConvertProcessOptionsAmazon({
            processAsync: false,
          }),
        }),
      ),
    ).rejects.toThrow(/lists standard, generative/);
  });

  test('Google rejects a prechunked request over 5000 bytes', async () => {
    await expect(
      new AudioHandlerGoogle().getAudio(
        new ConvertParamsGoogle({
          voiceId: 'en-US-Neural2-A',
          textChunks: ['a'.repeat(5001)],
          processOptions: new ConvertProcessOptionsGoogle({
            processAsync: false,
          }),
        }),
        new ApiKeyAuthenticationHeaderGoogle('test-google-key'),
      ),
    ).rejects.toThrow(/5000 bytes/);
  });

  test('Microsoft wraps a listed secondary locale and omits default prosody', async () => {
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
          const response: AxiosResponse = {
            data: Buffer.from([1]),
            status: 200,
            statusText: 'OK',
            headers: {},
            config: requestConfig,
          };
          return Promise.resolve(response);
        },
      }),
    );
    const voice = new VoiceMicrosoft({
      engines: ['neural'],
      code: 'en-US-BrianMultilingualNeural',
      name: 'Brian',
      nativeName: 'Brian',
      gender: 'Male',
      locale: VoiceLocale.fromCode('en-US'),
      secondaryLocales: ['de-DE', 'fr-FR'],
    });
    await new AudioHandlerMicrosoft().getAudio(
      new ConvertParamsMicrosoft({
        voice,
        text: 'Hallo.',
        rate: 'medium',
        secondaryLocale: 'de-DE',
        processOptions: new ConvertProcessOptionsMicrosoft({
          processAsync: false,
        }),
      }),
      new SubscriptionKeyAuthenticationHeaderMicrosoft('test-microsoft-key'),
    );
    const spoken = String(captured[0].data);
    expect(spoken).toContain('<lang xml:lang="de-DE">Hallo.</lang>');
    expect(spoken).toContain('rate="medium"');
    expect(spoken).not.toContain('pitch=');
    await expect(
      new AudioHandlerMicrosoft().getAudio(
        new ConvertParamsMicrosoft({
          voice,
          text: 'Hallo.',
          secondaryLocale: 'ja-JP',
          processOptions: new ConvertProcessOptionsMicrosoft({
            processAsync: false,
          }),
        }),
        new SubscriptionKeyAuthenticationHeaderMicrosoft('test-microsoft-key'),
      ),
    ).rejects.toThrow(/lists de-DE, fr-FR/);
  });
});
