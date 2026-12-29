import { validateEnv } from './env.validation';

const VALID_CONFIG = {
  DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
  JWT_ISSUER: 'test-issuer',
  JWT_AUDIENCE: 'test-audience',
  JWT_SECRET: 'super-secret-value',
  JWT_TTL_SECONDS: '3600',
};

describe('validateEnv', () => {
  it('should return a validated config object for valid input', () => {
    const result = validateEnv(VALID_CONFIG);
    expect(result.DATABASE_URL).toBe(VALID_CONFIG.DATABASE_URL);
    expect(result.JWT_SECRET).toBe(VALID_CONFIG.JWT_SECRET);
    expect(result.JWT_TTL_SECONDS).toBe(VALID_CONFIG.JWT_TTL_SECONDS);
  });

  it('should throw when JWT_SECRET is missing', () => {
    const { JWT_SECRET, ...rest } = VALID_CONFIG;
    void JWT_SECRET;
    expect(() => validateEnv(rest)).toThrow(/JWT_SECRET/);
  });

  it('should throw when DATABASE_URL is missing', () => {
    const { DATABASE_URL, ...rest } = VALID_CONFIG;
    void DATABASE_URL;
    expect(() => validateEnv(rest)).toThrow(/DATABASE_URL/);
  });

  it('should throw when JWT_TTL_SECONDS is not a number string', () => {
    expect(() => validateEnv({ ...VALID_CONFIG, JWT_TTL_SECONDS: 'not-a-number' })).toThrow();
  });

  it('should throw when JWT_ISSUER is missing', () => {
    const { JWT_ISSUER, ...rest } = VALID_CONFIG;
    void JWT_ISSUER;
    expect(() => validateEnv(rest)).toThrow(/JWT_ISSUER/);
  });
});
