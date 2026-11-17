import { z } from 'zod';

/**
 * Kiểm tra runtime cho payload health. Mọi JSON từ mạng phải đi qua Zod
 * trước khi dùng (AGENTS.md Luật 6) — không tin kiểu của OpenAPI một cách mù quáng.
 */
export const dependencyHealthSchema = z.object({
  name: z.string(),
  status: z.enum(['up', 'down']),
  latencyMs: z.number().int().nullable(),
  detail: z.string().nullable(),
});

export const healthReportSchema = z.object({
  status: z.enum(['up', 'down']),
  version: z.string(),
  uptimeSeconds: z.number(),
  checks: z.array(dependencyHealthSchema),
  checkedAt: z.string(),
});

export type HealthReportPayload = z.infer<typeof healthReportSchema>;
export type DependencyHealthPayload = z.infer<typeof dependencyHealthSchema>;
