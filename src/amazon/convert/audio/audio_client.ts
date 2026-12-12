import { HttpClientBase } from '../../../common/http/http_client_base.js';
import { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';
import axiosRetry, { IAxiosRetryConfig } from 'axios-retry';
import { installAmazonRequestSigner } from '../../auth/request_signer.js';

export class AudioClientAmazon extends HttpClientBase {
  constructor(client: AxiosInstance) {
    const retryConfig: IAxiosRetryConfig = {
      retries: 3,
      retryDelay: axiosRetry.exponentialDelay,
      retryCondition: axiosRetry.isRetryableError,
    };
    axiosRetry(client, retryConfig);
    installAmazonRequestSigner(client);
    super(client);
  }

  async send(requestConfig: AxiosRequestConfig): Promise<AxiosResponse> {
    requestConfig.headers = requestConfig.headers || {};
    requestConfig.headers['Content-Type'] = 'application/json';

    return await this.client.request(requestConfig);
  }
}
