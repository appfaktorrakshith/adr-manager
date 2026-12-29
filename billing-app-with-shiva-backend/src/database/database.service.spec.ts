import { DatabaseService } from './database.service';

describe('DatabaseService (MOCK_INFRA=1)', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv, MOCK_INFRA: '1' };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('reports healthy when MOCK_INFRA is set', async () => {
    const service = new DatabaseService();
    expect(await service.isHealthy()).toBe(true);
  });

  it('query returns empty rows when MOCK_INFRA is set', async () => {
    const service = new DatabaseService();
    const result = await service.query('SELECT 1');
    expect(result.rows).toEqual([]);
  });

  it('onApplicationShutdown does not throw when pool is null (mock mode)', async () => {
    const service = new DatabaseService();
    await expect(service.onApplicationShutdown()).resolves.toBeUndefined();
  });
});
