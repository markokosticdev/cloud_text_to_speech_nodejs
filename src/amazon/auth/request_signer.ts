import { AxiosInstance } from 'axios';
import {
  aws4Interceptor,
  CredentialsProvider,
  InterceptorOptions,
} from 'aws4-axios';
import { ConfigAmazon } from '../common/config.js';

const signedClients = new WeakSet<AxiosInstance>();

/**
 * Region and credentials are read when each request is signed, so a later
 * ConfigAmazon.init applies to the next request on an existing client.
 */
const signingOptions: InterceptorOptions = {
  service: 'polly',
  get region(): string {
    return ConfigAmazon.region;
  },
};

const credentialsProvider: CredentialsProvider = {
  getCredentials() {
    return Promise.resolve({
      accessKeyId: ConfigAmazon.keyId,
      secretAccessKey: ConfigAmazon.accessKey,
    });
  },
};

/**
 * Install one SigV4 request interceptor on an Axios instance.
 * Calling this again for the same instance does nothing, so chunked
 * synthesis cannot stack a new signer on every send.
 */
export function installAmazonRequestSigner(client: AxiosInstance): void {
  if (signedClients.has(client)) {
    return;
  }

  signedClients.add(client);
  client.interceptors.request.use(
    aws4Interceptor({
      instance: client,
      options: signingOptions,
      credentials: credentialsProvider,
    }),
  );
}
