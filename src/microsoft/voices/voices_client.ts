import { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';
import { HttpClientBase } from '../../common/http/http_client_base.js';
import { AuthenticationHeaderMicrosoft } from '../auth/authentication_types.js';
import axiosRetry, { IAxiosRetryConfig } from 'axios-retry';

export class VoicesClientMicrosoft extends HttpClientBase {
  constructor(client: AxiosInstance, header: AuthenticationHeaderMicrosoft) {
    const retryConfig: IAxiosRetryConfig = {
      retries: 3,
      retryDelay: axiosRetry.exponentialDelay,
      retryCondition: (error) => {
        return axiosRetry.isRetryableError(error);
      },
    };
    axiosRetry(client, retryConfig);
    super(client, header);
  }

  async send(requestConfig: AxiosRequestConfig): Promise<AxiosResponse> {
    const header = this.header;
    if (!header) {
      throw new Error('Microsoft authentication header is required');
    }
    requestConfig.headers = requestConfig.headers || {};
    requestConfig.headers[header.type] = header.headerValue;

    return await this.client.request(requestConfig);
  }
}
