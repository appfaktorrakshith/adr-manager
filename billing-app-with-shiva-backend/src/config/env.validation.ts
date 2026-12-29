import { plainToInstance } from 'class-transformer';
import { IsNumberString, IsString, validateSync } from 'class-validator';

export class EnvConfig {
  @IsString()
  DATABASE_URL!: string;

  @IsString()
  JWT_ISSUER!: string;

  @IsString()
  JWT_AUDIENCE!: string;

  @IsString()
  JWT_SECRET!: string;

  @IsNumberString()
  JWT_TTL_SECONDS!: string;
}

export function validateEnv(config: Record<string, unknown>): EnvConfig {
  const validated = plainToInstance(EnvConfig, config);
  const errors = validateSync(validated, { skipMissingProperties: false });

  if (errors.length > 0) {
    const missing = errors.map((e) => e.property).join(', ');
    throw new Error(`Missing or invalid required environment variables: ${missing}`);
  }
  return validated;
}
