import type { z } from 'zod';
import { moderationDecisionSchema } from '@rental-taydo/validation';
import { DomainErrors } from '../common/errors/domain-error.js';

export { moderationDecisionSchema };

export function parseBody<TSchema extends z.ZodTypeAny>(
  schema: TSchema,
  body: unknown,
): z.output<TSchema> {
  const result = schema.safeParse(body);
  if (!result.success) {
    const issues = result.error.issues;
    const first = issues[0];
    const path = first ? first.path.join('.') : 'body';
    const message = first ? first.message : 'Dữ liệu không hợp lệ';
    throw DomainErrors.validation('VALIDATION_ERROR', `${path}: ${message}`, { issues });
  }
  return result.data;
}
