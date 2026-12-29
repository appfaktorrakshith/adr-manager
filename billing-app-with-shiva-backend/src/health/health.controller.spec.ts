import { Test } from '@nestjs/testing';
import { DatabaseService } from '../database/database.service';
import { HealthController } from './health.controller';

describe('HealthController', () => {
  let controller: HealthController;
  let databaseService: { isHealthy: jest.Mock };

  beforeEach(async () => {
    databaseService = { isHealthy: jest.fn() };

    const module = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [{ provide: DatabaseService, useValue: databaseService }],
    }).compile();

    controller = module.get(HealthController);
  });

  it('returns status ok with databaseReachable true when DB is healthy', async () => {
    databaseService.isHealthy.mockResolvedValue(true);
    const result = await controller.getHealth();
    expect(result).toEqual({ status: 'ok', databaseReachable: true });
  });

  it('returns status ok with databaseReachable false when DB is unreachable', async () => {
    databaseService.isHealthy.mockResolvedValue(false);
    const result = await controller.getHealth();
    expect(result).toEqual({ status: 'ok', databaseReachable: false });
  });
});
