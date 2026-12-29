import { Injectable, Logger, OnApplicationShutdown } from '@nestjs/common';
import { Pool, type QueryResult } from 'pg';

@Injectable()
export class DatabaseService implements OnApplicationShutdown {
  private readonly logger = new Logger(DatabaseService.name);
  private readonly pool: Pool | null;
  private readonly isMock: boolean;

  constructor() {
    this.isMock = process.env['MOCK_INFRA'] === '1';

    if (!this.isMock) {
      // DO managed DB — private CA, cert verification disabled
      this.pool = new Pool({
        connectionString: process.env['DATABASE_URL'],
        ssl: { rejectUnauthorized: false },
      });

      this.pool.on('error', (err) => {
        this.logger.error(`Idle client error: ${err.message}`);
      });
    } else {
      this.pool = null;
      this.logger.warn('MOCK_INFRA=1 — PostgreSQL connection skipped');
    }
  }

  async query<T extends Record<string, unknown> = Record<string, unknown>>(
    text: string,
    params?: unknown[],
  ): Promise<QueryResult<T>> {
    if (this.isMock) {
      return { rows: [], rowCount: 0, command: '', oid: 0, fields: [] };
    }
    return this.pool!.query<T>(text, params);
  }

  async isHealthy(): Promise<boolean> {
    if (this.isMock) return true;
    try {
      await this.pool!.query('SELECT 1');
      return true;
    } catch (err) {
      this.logger.error(`Health probe failed: ${(err as Error).message}`);
      return false;
    }
  }

  async onApplicationShutdown(): Promise<void> {
    if (this.pool) {
      await this.pool.end();
    }
  }
}
