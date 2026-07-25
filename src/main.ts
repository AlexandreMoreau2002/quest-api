import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

const PORT_ERROR = 'Expected an integer between 1 and 65535.';

export function resolvePort(port: string | undefined): number {
  if (port === undefined || port === '') {
    return 3001;
  }

  if (!/^\d+$/.test(port)) {
    throw new Error(`Invalid PORT value "${port}". ${PORT_ERROR}`);
  }

  const parsedPort = Number(port);
  if (!Number.isSafeInteger(parsedPort) || parsedPort < 1 || parsedPort > 65535) {
    throw new Error(`Invalid PORT value "${port}". ${PORT_ERROR}`);
  }

  return parsedPort;
}

export function corsOptionsFor(nodeEnv: string | undefined, webOrigin: string | undefined) {
  if (nodeEnv !== 'development' || webOrigin === undefined || webOrigin.trim() === '') {
    return undefined;
  }

  return { origin: webOrigin };
}

export async function bootstrap() {
  const port = resolvePort(process.env.PORT);
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );
  const corsOptions = corsOptionsFor(process.env.NODE_ENV, process.env.WEB_ORIGIN);
  if (corsOptions !== undefined) {
    app.enableCors(corsOptions);
  }
  await app.listen(port);
}

if (require.main === module) {
  void bootstrap();
}
