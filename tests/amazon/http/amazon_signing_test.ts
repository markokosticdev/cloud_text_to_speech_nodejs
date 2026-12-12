import { jest } from '@jest/globals';
import axios, {
  AxiosInstance,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from 'axios';
import { AudioClientAmazon } from '../../../src/amazon/convert/audio/audio_client.js';
import { VoicesClientAmazon } from '../../../src/amazon/voices/voices_client.js';
import { AudioHandlerAmazon } from '../../../src/amazon/convert/audio/audio_handler.js';
import { ConvertParamsAmazon } from '../../../src/amazon/convert/convert_params.js';
import { ConvertProcessOptionsAmazon } from '../../../src/amazon/convert/convert_process_options.js';
import { ConfigAmazon } from '../../../src/amazon/common/config.js';

const FIRST_KEY = 'AKIATESTKEY00000001';
const SECOND_KEY = 'AKIATESTKEY00000002';

function requestInterceptorCount(client: AxiosInstance): number {
  const manager = client.interceptors.request as unknown as {
    handlers: Array<unknown | null>;
  };
  return manager.handlers.filter((handler) => handler != null).length;
}

function headerValue(
  config: InternalAxiosRequestConfig,
  name: string,
): string {
  const raw = config.headers.get(name);
  if (Array.isArray(raw)) {
    return String(raw[0] ?? '');
  }
  return raw == null ? '' : String(raw);
}

function authorization(config: InternalAxiosRequestConfig): string {
  return headerValue(config, 'Authorization');
}

function mockClient(
  captured: InternalAxiosRequestConfig[],
  data: unknown = new Uint8Array([1, 2, 3]),
): AxiosInstance {
  return axios.create({
    adapter: (config) => {
      captured.push(config);
      const response: AxiosResponse = {
        data,
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
      return Promise.resolve(response);
    },
  });
}

describe('Amazon request signing', () => {
  beforeEach(() => {
    ConfigAmazon.init({
      keyId: FIRST_KEY,
      accessKey: 'testSecretAccessKeyOne',
      region: 'us-east-1',
    });
  });

  test('registers the signer once and signs every send with the current credentials', async () => {
    const captured: InternalAxiosRequestConfig[] = [];
    const client = mockClient(captured);
    const useSpy = jest.spyOn(client.interceptors.request, 'use');
    const audioClient = new AudioClientAmazon(client);
    const interceptorsAfterConstruct = requestInterceptorCount(client);
    const registrationsAfterConstruct = useSpy.mock.calls.length;

    await audioClient.send({
      url: 'https://polly.us-east-1.amazonaws.com/v1/speech',
      method: 'POST',
      data: JSON.stringify({ Text: 'one' }),
    });

    ConfigAmazon.init({
      keyId: SECOND_KEY,
      accessKey: 'testSecretAccessKeyTwo',
      region: 'eu-west-1',
    });

    await audioClient.send({
      url: 'https://polly.eu-west-1.amazonaws.com/v1/speech',
      method: 'POST',
      data: JSON.stringify({ Text: 'two' }),
    });

    await Promise.all([
      audioClient.send({
        url: 'https://polly.eu-west-1.amazonaws.com/v1/speech',
        method: 'POST',
        data: JSON.stringify({ Text: 'three' }),
      }),
      audioClient.send({
        url: 'https://polly.eu-west-1.amazonaws.com/v1/speech',
        method: 'POST',
        data: JSON.stringify({ Text: 'four' }),
      }),
    ]);

    expect(requestInterceptorCount(client)).toBe(interceptorsAfterConstruct);
    expect(useSpy.mock.calls.length).toBe(registrationsAfterConstruct);
    expect(captured).toHaveLength(4);

    const first = authorization(captured[0]);
    const second = authorization(captured[1]);
    expect(first).toContain(`Credential=${FIRST_KEY}/`);
    expect(first).toContain('/us-east-1/polly/aws4_request');
    expect(second).toContain(`Credential=${SECOND_KEY}/`);
    expect(second).toContain('/eu-west-1/polly/aws4_request');
    expect(first).not.toBe(second);
    expect(headerValue(captured[0], 'Content-Type')).toBe('application/json');

    const third = authorization(captured[2]);
    const fourth = authorization(captured[3]);
    expect(third.startsWith('AWS4-HMAC-SHA256 ')).toBe(true);
    expect(fourth.startsWith('AWS4-HMAC-SHA256 ')).toBe(true);
    expect(third).not.toBe(fourth);
  });

  test('does not add another signer when the same Axios instance is wrapped twice', () => {
    const client = mockClient([]);
    const useSpy = jest.spyOn(client.interceptors.request, 'use');
    new AudioClientAmazon(client);
    const afterFirst = useSpy.mock.calls.length;
    new AudioClientAmazon(client);

    expect(useSpy.mock.calls.length).toBe(afterFirst + 1);
    expect(requestInterceptorCount(client)).toBe(3);
  });

  test('signs voice list requests without stacking interceptors', async () => {
    const captured: InternalAxiosRequestConfig[] = [];
    const client = mockClient(captured, { Voices: [] });
    const voicesClient = new VoicesClientAmazon(client);
    const interceptorsAfterConstruct = requestInterceptorCount(client);

    await voicesClient.send({
      url: 'https://polly.us-east-1.amazonaws.com/v1/voices',
      method: 'GET',
    });
    await voicesClient.send({
      url: 'https://polly.us-east-1.amazonaws.com/v1/voices',
      method: 'GET',
    });

    expect(requestInterceptorCount(client)).toBe(interceptorsAfterConstruct);
    expect(authorization(captured[0])).toContain('/us-east-1/polly/aws4_request');
    expect(authorization(captured[1])).toContain('/us-east-1/polly/aws4_request');
  });

  test('chunked synthesis keeps a single signer and joins audio', async () => {
    const instances: AxiosInstance[] = [];
    const captured: InternalAxiosRequestConfig[] = [];
    const originalCreate = axios.create.bind(axios);
    const createSpy = jest
      .spyOn(axios, 'create')
      .mockImplementation((config) => {
        const instance = originalCreate({
          ...config,
          adapter: (requestConfig: InternalAxiosRequestConfig) => {
            captured.push(requestConfig);
            const body = String(requestConfig.data);
            const bytes = body.includes('Beta')
              ? new Uint8Array([5, 6]).buffer
              : new Uint8Array([1, 2, 3]).buffer;
            const response: AxiosResponse = {
              data: bytes,
              status: 200,
              statusText: 'OK',
              headers: {},
              config: requestConfig,
            };
            return Promise.resolve(response);
          },
        });
        instances.push(instance);
        return instance;
      });

    try {
      const result = await new AudioHandlerAmazon().getAudio(
        new ConvertParamsAmazon({
          voiceId: 'Joanna',
          textChunks: ['Alpha', 'Beta'],
          processOptions: new ConvertProcessOptionsAmazon({
            processAsync: true,
            processLimit: 2,
          }),
        }),
      );

      expect(instances).toHaveLength(1);
      expect(requestInterceptorCount(instances[0])).toBe(2);
      expect(captured).toHaveLength(2);
      expect(captured.every((config) => authorization(config).includes('/polly/aws4_request'))).toBe(true);
      expect(Array.from(result.audio)).toEqual([1, 2, 3, 5, 6]);
    } finally {
      createSpy.mockRestore();
    }
  });
});
