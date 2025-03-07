import { NestFactory, Reflector } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { ConfigService } from '@nestjs/config';

import { JwtGuard } from './auth/guard/jwt-auth.guard';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api/v1');

  app.useGlobalGuards(new JwtGuard(new Reflector()));

  const config = new DocumentBuilder()
    .setTitle('Vextar - Blueprint')
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
      'access-token',
    )
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  await app.listen(new ConfigService().get('HTTP_PORT'));
  console.log(
    `Server is running on port http://localhost:${new ConfigService().get('HTTP_PORT')}/api/docs`,
  );
}
bootstrap();
