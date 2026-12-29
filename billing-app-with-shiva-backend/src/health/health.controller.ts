import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Public } from '../auth/decorators/public.decorator';
import { DatabaseService } from '../database/database.service';

interface HealthResponse {
  status: string;
  databaseReachable: boolean;
}

@ApiTags('health')
@Controller()
export class HealthController {
  constructor(private readonly databaseService: DatabaseService) {}

  @Public()
  @Get('health')
  @ApiOperation({ summary: 'Service health probe' })
  @ApiResponse({ status: 200, description: 'Service is up' })
  async getHealth(): Promise<HealthResponse> {
    const databaseReachable = await this.databaseService.isHealthy();
    return { status: 'ok', databaseReachable };
  }
}
