import { getCorsOptions } from './cors.config';

type OriginFn = (
  origin: string | undefined,
  callback: (err: Error | null, allow?: boolean | string) => void,
) => void;

function resolveOrigin(originFn: OriginFn, origin: string | undefined): Promise<string | boolean | undefined> {
  return new Promise((resolve) => {
    originFn(origin, (_err, allow) => resolve(allow));
  });
}

describe('getCorsOptions', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('defaults to localhost:6482 when CORS_ALLOWED_ORIGINS is unset', async () => {
    delete process.env['CORS_ALLOWED_ORIGINS'];
    const options = getCorsOptions();
    const originFn = options.origin as OriginFn;
    const result = await resolveOrigin(originFn, 'http://localhost:6482');
    expect(result).toBe('http://localhost:6482');
  });

  it('echoes the matched origin back', async () => {
    process.env['CORS_ALLOWED_ORIGINS'] = 'http://app.example.com';
    const options = getCorsOptions();
    const originFn = options.origin as OriginFn;
    const result = await resolveOrigin(originFn, 'http://app.example.com');
    expect(result).toBe('http://app.example.com');
  });

  it('denies unknown origins', async () => {
    process.env['CORS_ALLOWED_ORIGINS'] = 'http://localhost:6482';
    const options = getCorsOptions();
    const originFn = options.origin as OriginFn;
    const result = await resolveOrigin(originFn, 'http://evil.example');
    expect(result).toBe(false);
  });

  it('supports comma-separated origins', async () => {
    process.env['CORS_ALLOWED_ORIGINS'] = 'http://origin-a.test, http://origin-b.test';
    const options = getCorsOptions();
    const originFn = options.origin as OriginFn;
    expect(await resolveOrigin(originFn, 'http://origin-a.test')).toBe('http://origin-a.test');
    expect(await resolveOrigin(originFn, 'http://origin-b.test')).toBe('http://origin-b.test');
    expect(await resolveOrigin(originFn, 'http://origin-c.test')).toBe(false);
  });

  it('denies requests with no origin', async () => {
    delete process.env['CORS_ALLOWED_ORIGINS'];
    const options = getCorsOptions();
    const originFn = options.origin as OriginFn;
    const result = await resolveOrigin(originFn, undefined);
    expect(result).toBe(false);
  });

  it('enables credentials', () => {
    const options = getCorsOptions();
    expect(options.credentials).toBe(true);
  });
});
