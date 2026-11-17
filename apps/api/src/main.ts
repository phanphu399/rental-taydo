import 'reflect-metadata';

import { randomUUID } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import fastifyCookie from '@fastify/cookie';
import fastifyCors from '@fastify/cors';
import fastifyHelmet from '@fastify/helmet';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { config as loadDotenv } from 'dotenv';

import { AppModule } from './app.module.js';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';
import { JsonLogger } from './common/logger/json.logger.js';
import { getApiEnv } from './config/env.js';

const here = dirname(fileURLToPath(import.meta.url));
// `.env` nằm ở repository root: apps/api/src → ../../.. và apps/api/dist → ../../..
loadDotenv({ path: join(here, '..', '..', '..', '.env'), override: false, quiet: true });

const REQUEST_ID_PATTERN = /^[A-Za-z0-9._-]{8,64}$/;

async function bootstrap(): Promise<void> {
  const env = getApiEnv();

  const adapter = new FastifyAdapter({ trustProxy: true, bodyLimit: 1_048_576 });

  const app = await NestFactory.create<NestFastifyApplication>(AppModule, adapter, {
    logger: new JsonLogger(env.APP_VERSION),
  });

  app.setGlobalPrefix(env.API_PREFIX.replace(/^\/+/, ''));
  app.useGlobalFilters(new AllExceptionsFilter());
  app.enableShutdownHooks();

  const fastify = app.getHttpAdapter().getInstance();

  // Request-id: nhận từ gateway nếu hợp lệ, ngược lại tự sinh.
  fastify.addHook('onRequest', (request, reply, done) => {
    const incoming = request.headers['x-request-id'];
    const requestId =
      typeof incoming === 'string' && REQUEST_ID_PATTERN.test(incoming) ? incoming : randomUUID();
    request.id = requestId;
    void reply.header('x-request-id', requestId);
    done();
  });

  await app.register(fastifyHelmet, { contentSecurityPolicy: false });
  // Cookie phiên: HttpOnly + SameSite=Lax. `Secure` do controller quyết định theo NODE_ENV.
  await app.register(fastifyCookie, {
    secret: env.JWT_REFRESH_SECRET,
    parseOptions: { sameSite: 'lax', path: '/' },
  });
  await app.register(fastifyCors, {
    origin: env.CORS_ORIGINS,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  });

  await app.listen(env.API_PORT, '0.0.0.0');

  process.stdout.write(
    `API sẵn sàng tại http://localhost:${env.API_PORT}${env.API_PREFIX}/health (v${env.APP_VERSION})\n`,
  );
}

bootstrap().catch((error: unknown) => {
  process.stderr.write(
    `Không khởi động được API: ${error instanceof Error ? error.message : String(error)}\n`,
  );
  process.exitCode = 1;
});
