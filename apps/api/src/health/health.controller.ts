import { Controller, Get, Inject, Res } from '@nestjs/common';
import type { ApiResponse, HealthReport } from '@rental-taydo/shared-types';
import type { FastifyReply } from 'fastify';

import { Public } from '../common/decorators/access.decorators.js';
import { getApiEnv } from '../config/env.js';
import { HealthService } from './health.service.js';

/** `GET /api/v1/health` — trạng thái tổng hợp; 503 khi có phụ thuộc lỗi. */
@Public()
@Controller('health')
export class HealthController {
  constructor(@Inject(HealthService) private readonly healthService: HealthService) {}

  @Get()
  async get(
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<ApiResponse<HealthReport, null>> {
    const report = await this.healthService.check(getApiEnv());
    if (report.status === 'down') {
      reply.status(503);
    }
    return { data: report, meta: null };
  }

  /** `GET /api/v1/health/ready` — dùng cho healthcheck của orchestrator. */
  @Get('ready')
  async ready(
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<ApiResponse<{ ready: boolean }, null>> {
    const report = await this.healthService.check(getApiEnv());
    const ready = report.checks.every((check) => check.status === 'up');
    if (!ready) {
      reply.status(503);
    }
    return { data: { ready }, meta: null };
  }
}
