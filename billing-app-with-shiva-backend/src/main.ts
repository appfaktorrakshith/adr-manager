import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { getCorsOptions } from './config/cors.config';
import { HttpExceptionFilter } from './common/errors/http-exception.filter';
import { StructuredLogger } from './common/logging/structured-logger';

async function bootstrap(): Promise<void> {
  const logger = new StructuredLogger();

  const app = await NestFactory.create(AppModule, { logger });

  app.enableCors(getCorsOptions());
  app.useGlobalFilters(new HttpExceptionFilter());

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Billing App with Shiva — Backend API')
    .setDescription('Modular monolith REST API for billing records management')
    .setVersion('0.1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api-docs', app, document);

  const port = parseInt(process.env['PORT'] ?? '7133', 10);
  await app.listen(port);
  logger.log(`Application listening on port ${port}`, 'Bootstrap');
}

bootstrap();
