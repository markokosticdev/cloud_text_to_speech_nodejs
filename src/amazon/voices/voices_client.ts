import { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';
import { HttpClientBase } from '../../common/http/http_client_base.js';
import axiosRetry, { IAxiosRetryConfig } from 'axios-retry';
import { installAmazonRequestSigner } from '../auth/request_signer.js';

export class VoicesClientAmazon extends HttpClientBase {
  constructor(client: AxiosInstance) {
    const retryConfig: IAxiosRetryConfig = {
      retries: 3,
      retryDelay: axiosRetry.exponentialDelay,
      retryCondition: (error) => {
        return axiosRetry.isRetryableError(error);
      },
    };
    axiosRetry(client, retryConfig);
    installAmazonRequestSigner(client);
    super(client);
  }

  async send(requestConfig: AxiosRequestConfig): Promise<AxiosResponse> {
    return await this.client.request(requestConfig);
  }
}
