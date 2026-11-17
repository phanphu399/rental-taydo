import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { FastifyReply, FastifyRequest } from 'fastify';

import { DomainError } from '../errors/domain-error.js';

interface ErrorPayload {
  error: {
    code: string;
    message: string;
    details: Record<string, unknown> | null;
    requestId: string;
  };
}

/**
 * Chuẩn hóa mọi lỗi về `{ error: { code, message, details, requestId } }`.
 * Không trả stack trace, tên bảng, câu SQL hay chuỗi kết nối ra client.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<FastifyRequest>();
    const reply = http.getResponse<FastifyReply>();

    if (!(exception instanceof DomainError) && !(exception instanceof HttpException)) {
      // Chỉ log nội bộ; response vẫn không lộ stack/tên bảng/câu SQL.
      this.logger.error(
        `Lỗi không xử lý tại ${request.method} ${request.url} (requestId=${request.id})`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    const { status, code, message, details } = normalize(exception);
    const requestId = request.id;

    const payload: ErrorPayload = { error: { code, message, details, requestId } };
    reply.status(status).send(payload);
  }
}

interface Normalized {
  readonly status: number;
  readonly code: string;
  readonly message: string;
  readonly details: Record<string, unknown> | null;
}

function normalize(exception: unknown): Normalized {
  if (exception instanceof DomainError) {
    return {
      status: exception.status,
      code: exception.code,
      message: exception.message,
      details: exception.details,
    };
  }

  if (exception instanceof HttpException) {
    const status = exception.getStatus();
    const response = exception.getResponse();
    if (typeof response === 'string') {
      return { status, code: codeForStatus(status), message: response, details: null };
    }
    const body = response as Record<string, unknown>;
    const rawMessage = body['message'];
    const message = Array.isArray(rawMessage)
      ? rawMessage.join('; ')
      : typeof rawMessage === 'string'
        ? rawMessage
        : exception.message;
    return { status, code: codeForStatus(status), message, details: null };
  }

  return {
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    code: 'INTERNAL_ERROR',
    message: 'Lỗi hệ thống, vui lòng thử lại sau',
    details: null,
  };
}

function codeForStatus(status: number): string {
  switch (status) {
    case HttpStatus.BAD_REQUEST:
      return 'BAD_REQUEST';
    case HttpStatus.UNAUTHORIZED:
      return 'UNAUTHORIZED';
    case HttpStatus.FORBIDDEN:
      return 'FORBIDDEN';
    case HttpStatus.NOT_FOUND:
      return 'NOT_FOUND';
    case HttpStatus.CONFLICT:
      return 'CONFLICT';
    case HttpStatus.UNPROCESSABLE_ENTITY:
      return 'VALIDATION_FAILED';
    case HttpStatus.TOO_MANY_REQUESTS:
      return 'RATE_LIMITED';
    default:
      return 'INTERNAL_ERROR';
  }
}
