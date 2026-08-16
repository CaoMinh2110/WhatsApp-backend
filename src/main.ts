import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
  app.enableCors(); // tạm thời cho mọi origin, vì dự án chưa cần bảo mật
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
