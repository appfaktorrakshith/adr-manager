import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createApiClient } from './api-client.js';
import { _setConfigForTest, _resetConfigCache } from './runtime-config.js';

describe('createApiClient', () => {
  beforeEach(() => {
    _resetConfigCache();
    _setConfigForTest({ apiBaseUrl: 'http://localhost:9999' });
  });

  it('attaches Authorization Bearer header when token is set', async () => {
    const capturedHeaders: Record<string, string> = {};
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((_url: string, init?: RequestInit) => {
        const h = new Headers(init?.headers);
        h.forEach((v, k) => {
          capturedHeaders[k] = v;
        });
        return Promise.resolve(new Response('{}', { status: 200 }));
      }),
    );

    const client = createApiClient({
      getToken: () => 'my-secret-token',
      onUnauthorized: vi.fn(),
    });

    await client.request('/api/test');

    expect(capturedHeaders['authorization']).toBe('Bearer my-secret-token');

    vi.unstubAllGlobals();
  });

  it('omits Authorization header when token is null', async () => {
    const capturedHeaders: Record<string, string> = {};
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((_url: string, init?: RequestInit) => {
        const h = new Headers(init?.headers);
        h.forEach((v, k) => {
          capturedHeaders[k] = v;
        });
        return Promise.resolve(new Response('{}', { status: 200 }));
      }),
    );

    const client = createApiClient({ getToken: () => null, onUnauthorized: vi.fn() });
    await client.request('/api/test');

    expect(capturedHeaders['authorization']).toBeUndefined();

    vi.unstubAllGlobals();
  });

  it('calls onUnauthorized when server returns 401', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('Unauthorized', { status: 401 })),
    );

    const onUnauthorized = vi.fn();
    const client = createApiClient({ getToken: () => 'token', onUnauthorized });

    await client.request('/api/protected');

    expect(onUnauthorized).toHaveBeenCalledOnce();

    vi.unstubAllGlobals();
  });

  it('does not call onUnauthorized on 200 responses', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('{}', { status: 200 })),
    );

    const onUnauthorized = vi.fn();
    const client = createApiClient({ getToken: () => 'token', onUnauthorized });

    await client.request('/api/data');

    expect(onUnauthorized).not.toHaveBeenCalled();

    vi.unstubAllGlobals();
  });

  it('sets credentials to omit (no cookies)', async () => {
    let capturedInit: RequestInit | undefined;
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((_url: string, init?: RequestInit) => {
        capturedInit = init;
        return Promise.resolve(new Response('{}', { status: 200 }));
      }),
    );

    const client = createApiClient({ getToken: () => null, onUnauthorized: vi.fn() });
    await client.request('/api/test');

    expect(capturedInit?.credentials).toBe('omit');

    vi.unstubAllGlobals();
  });
});
