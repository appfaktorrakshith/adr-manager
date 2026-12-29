import { getConfig } from './runtime-config.js';

export type ApiClientOptions = {
  getToken: () => string | null;
  onUnauthorized: () => void;
};

export type ApiClient = {
  request: (path: string, init?: RequestInit) => Promise<Response>;
};

export function createApiClient({ getToken, onUnauthorized }: ApiClientOptions): ApiClient {
  async function request(path: string, init: RequestInit = {}): Promise<Response> {
    const { apiBaseUrl } = await getConfig();
    const url = `${apiBaseUrl}${path}`;

    const headers = new Headers(init.headers);
    const token = getToken();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }

    const response = await fetch(url, {
      ...init,
      headers,
      credentials: 'omit',
    });

    if (response.status === 401) {
      onUnauthorized();
    }

    return response;
  }

  return { request };
}
