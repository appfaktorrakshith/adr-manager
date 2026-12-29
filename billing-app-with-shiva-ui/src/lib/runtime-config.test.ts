import { describe, it, expect, beforeEach, vi } from 'vitest';
import { getConfig, _resetConfigCache, _setConfigForTest } from './runtime-config.js';

describe('getConfig', () => {
  beforeEach(() => {
    _resetConfigCache();
  });

  it('returns apiBaseUrl from config.json when fetch succeeds', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ apiBaseUrl: 'https://api.example.test' }),
      }),
    );

    const config = await getConfig();
    expect(config.apiBaseUrl).toBe('https://api.example.test');

    vi.unstubAllGlobals();
  });

  it('returns empty apiBaseUrl when config.json fetch fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network error')));

    const config = await getConfig();
    expect(config.apiBaseUrl).toBe('');

    vi.unstubAllGlobals();
  });

  it('returns empty apiBaseUrl when config.json returns non-ok response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
      }),
    );

    const config = await getConfig();
    expect(config.apiBaseUrl).toBe('');

    vi.unstubAllGlobals();
  });

  it('caches the config after first successful fetch', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ apiBaseUrl: 'https://api.example.test' }),
    });
    vi.stubGlobal('fetch', mockFetch);

    await getConfig();
    await getConfig();

    expect(mockFetch).toHaveBeenCalledTimes(1);

    vi.unstubAllGlobals();
  });

  it('_setConfigForTest bypasses fetch', async () => {
    _setConfigForTest({ apiBaseUrl: 'http://test-server:9000' });

    const config = await getConfig();
    expect(config.apiBaseUrl).toBe('http://test-server:9000');
  });
});
