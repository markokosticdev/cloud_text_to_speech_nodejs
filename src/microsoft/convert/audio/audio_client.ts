import { HttpClientBase } from '../../../common/http/http_client_base.js';
import { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';
import { AuthenticationHeaderMicrosoft } from '../../auth/authentication_types.js';
import axiosRetry, { IAxiosRetryConfig } from 'axios-retry';
import { AudioTypeHeaderMicrosoft } from './audio_type_header.js';

export class AudioClientMicrosoft extends HttpClientBase {
  private _audioTypeHeader: AudioTypeHeaderMicrosoft;

  constructor(
    client: AxiosInstance,
    header: AuthenticationHeaderMicrosoft,
    audioTypeHeader: AudioTypeHeaderMicrosoft,
  ) {
    const retryConfig: IAxiosRetryConfig = {
      retries: 3,
      retryDelay: axiosRetry.exponentialDelay,
      retryCondition: axiosRetry.isRetryableError,
    };
    axiosRetry(client, retryConfig);
    super(client, header);
    this._audioTypeHeader = audioTypeHeader;
  }

  async send(requestConfig: AxiosRequestConfig): Promise<AxiosResponse> {
    const header = this.header;
    if (!header) {
      throw new Error('Microsoft authentication header is required');
    }
    requestConfig.headers = requestConfig.headers || {};
    requestConfig.headers[header.type] = header.headerValue;
    requestConfig.headers[this._audioTypeHeader.type] =
      this._audioTypeHeader.value;
    requestConfig.headers['Content-Type'] = 'application/ssml+xml';
    if (
      !requestConfig.headers['User-Agent'] &&
      !requestConfig.headers['user-agent']
    ) {
      requestConfig.headers['User-Agent'] = 'cloud_text_to_speech';
    }

    return await this.client.request(requestConfig);
  }
}
