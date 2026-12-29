import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

@ApiTags('api')
@ApiBearerAuth()
@Controller('api')
export class AppController {
  @Get('ping')
  @ApiOperation({ summary: 'Protected connectivity probe — requires valid JWT' })
  @ApiResponse({ status: 200, description: 'Token is valid' })
  @ApiResponse({ status: 401, description: 'Missing or invalid bearer token' })
  ping(): { pong: boolean } {
    return { pong: true };
  }
}
