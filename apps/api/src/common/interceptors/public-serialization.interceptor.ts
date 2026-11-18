import {
  type CallHandler,
  type ExecutionContext,
  Inject,
  Injectable,
  Logger,
  type NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { FastifyRequest } from 'fastify';
import { map, type Observable } from 'rxjs';

import { IS_PUBLIC_KEY } from '../decorators/access.decorators.js';
import { DomainErrors } from '../errors/domain-error.js';

/**
 * Danh sách khóa cấm rò rỉ (AGENTS.md mục 3 Luật 2, docs/02 mục 4.5.2).
 * So sánh sau khi chuẩn hóa: bỏ `_`/`-` và lowercase, nên bắt được cả camelCase.
 */
const FORBIDDEN_KEYS: ReadonlySet<string> = new Set(
  [
    'exact_address',
    'exact_location',
    'exact_lat',
    'exact_lng',
    'owner_phone',
    'broker_phone',
    'partner_phone',
    'phone_hash',
    'phone_encrypted',
    'commission_rate',
    'commission_months',
    'commission_type',
    'commission_value',
    'commission_min_amount',
    'internal_note',
    'listing_id',
    'note',
    'owner_id_card',
    'contract_url',
    'legal_document_url',
    'storage_key',
    'partner_id',
    'created_by',
    'verified_by',
    'deleted_at',
    'password_hash',
    'totp_secret',
    'two_factor_secret_encrypted',
    'refresh_token_hash',
    'token_hash',
  ].map(normalizeKey),
);

function normalizeKey(key: string): string {
  return key.replace(/[_-]/g, '').toLowerCase();
}

/** Trả về đường dẫn đầu tiên chứa khóa cấm, hoặc `null` nếu sạch. */
export function findForbiddenKey(payload: unknown, path = '$'): string | null {
  if (payload === null || payload === undefined) return null;
  if (payload instanceof Date || Buffer.isBuffer(payload)) return null;
  if (Array.isArray(payload)) {
    for (let index = 0; index < payload.length; index += 1) {
      const found = findForbiddenKey(payload[index], `${path}[${index}]`);
      if (found !== null) return found;
    }
    return null;
  }
  if (typeof payload !== 'object') return null;

  for (const [key, value] of Object.entries(payload as Record<string, unknown>)) {
    const childPath = `${path}.${key}`;
    if (FORBIDDEN_KEYS.has(normalizeKey(key))) return childPath;
    const found = findForbiddenKey(value, childPath);
    if (found !== null) return found;
  }
  return null;
}

/**
 * Lớp chặn cuối: mọi response của route `@Public()` bị quét khóa cấm.
 * Fail closed — thà 500 còn hơn rò rỉ SĐT/địa chỉ thật/tọa độ thật.
 */
@Injectable()
export class PublicSerializationInterceptor implements NestInterceptor {
  private readonly logger = new Logger(PublicSerializationInterceptor.name);

  constructor(@Inject(Reflector) private readonly reflector: Reflector) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!isPublic) return next.handle();

    const request = context.switchToHttp().getRequest<FastifyRequest>();
    return next.handle().pipe(
      map((payload: unknown) => {
        const leaked = findForbiddenKey(payload);
        if (leaked !== null) {
          this.logger.error(
            `Phát hiện khóa cấm trong response công khai: ${leaked} (${request.method} ${request.url})`,
          );
          throw DomainErrors.publicDtoLeak(leaked);
        }
        return payload;
      }),
    );
  }
}
