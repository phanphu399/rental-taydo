/**
 * Tài liệu OpenAPI tối thiểu cho Phase 1 — nguồn sinh `packages/api-client`.
 * Từ Phase 2 thay bằng `@nestjs/swagger` khi số endpoint tăng.
 */

export const openApiDocument = {
  openapi: '3.1.0',
  info: {
    title: 'TayDo Rental API',
    version: '0.1.0',
    description: 'API nội bộ và công khai của nền tảng bất động sản TayDo Rental — Cần Thơ.',
  },
  servers: [{ url: 'http://localhost:3001/api/v1', description: 'Local' }],
  paths: {
    '/health': {
      get: {
        operationId: 'getHealth',
        summary: 'Trạng thái tổng hợp của API và các phụ thuộc',
        tags: ['health'],
        responses: {
          '200': {
            description: 'Tất cả phụ thuộc hoạt động bình thường',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/HealthReportEnvelope' } },
            },
          },
          '503': {
            description: 'Ít nhất một phụ thuộc không sẵn sàng',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/HealthReportEnvelope' } },
            },
          },
        },
      },
    },
    '/health/ready': {
      get: {
        operationId: 'getHealthReady',
        summary: 'Kiểm tra mức sẵn sàng cho orchestrator',
        tags: ['health'],
        responses: {
          '200': {
            description: 'Sẵn sàng nhận lưu lượng',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/ReadyEnvelope' } },
            },
          },
          '503': {
            description: 'Chưa sẵn sàng',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/ReadyEnvelope' } },
            },
          },
        },
      },
    },
  },
  components: {
    schemas: {
      DependencyHealth: {
        type: 'object',
        required: ['name', 'status', 'latencyMs', 'detail'],
        properties: {
          name: { type: 'string' },
          status: { type: 'string', enum: ['up', 'down'] },
          latencyMs: { type: ['integer', 'null'] },
          detail: { type: ['string', 'null'] },
        },
      },
      HealthReport: {
        type: 'object',
        required: ['status', 'version', 'uptimeSeconds', 'checks', 'checkedAt'],
        properties: {
          status: { type: 'string', enum: ['up', 'down'] },
          version: { type: 'string' },
          uptimeSeconds: { type: 'integer' },
          checks: {
            type: 'array',
            items: { $ref: '#/components/schemas/DependencyHealth' },
          },
          checkedAt: { type: 'string', format: 'date-time' },
        },
      },
      HealthReportEnvelope: {
        type: 'object',
        required: ['data', 'meta'],
        properties: {
          data: { $ref: '#/components/schemas/HealthReport' },
          meta: { type: 'null' },
        },
      },
      ReadyEnvelope: {
        type: 'object',
        required: ['data', 'meta'],
        properties: {
          data: {
            type: 'object',
            required: ['ready'],
            properties: { ready: { type: 'boolean' } },
          },
          meta: { type: 'null' },
        },
      },
    },
  },
} as const;
