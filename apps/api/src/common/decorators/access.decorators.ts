import { createParamDecorator, type ExecutionContext, SetMetadata } from '@nestjs/common';
import type { RoleCode } from '@rental-taydo/shared-types';
import type { FastifyRequest } from 'fastify';

import type { Permission } from '../security/permissions.js';
import type { RequestUser } from '../security/request-user.js';

export const IS_PUBLIC_KEY = 'rental:is-public';
export const ROLES_KEY = 'rental:roles';
export const PERMISSIONS_KEY = 'rental:permissions';
export const POLICY_KEY = 'rental:policy';
export const REQUIRE_STEP_UP_KEY = 'rental:require-step-up';

/** Route công khai: bỏ qua xác thực nhưng vẫn bị quét khóa cấm DTO. */
export const Public = (): MethodDecorator & ClassDecorator => SetMetadata(IS_PUBLIC_KEY, true);

export const Roles = (...roles: RoleCode[]): MethodDecorator & ClassDecorator =>
  SetMetadata(ROLES_KEY, roles);

export const Permissions = (...permissions: Permission[]): MethodDecorator & ClassDecorator =>
  SetMetadata(PERMISSIONS_KEY, permissions);

export type PolicyHandler = (
  user: RequestUser,
  request: FastifyRequest,
) => void | Promise<void>;

/** Policy chạy sau RBAC, nhận actor + request để kiểm tra quan hệ trên bản ghi cụ thể. */
export const CheckPolicy = (handler: PolicyHandler): MethodDecorator =>
  SetMetadata(POLICY_KEY, handler);

/**
 * Thao tác đặc biệt nhạy cảm: yêu cầu header `x-mfa-proof` hợp lệ do
 * `POST /internal/auth/step-up` phát hành (dùng một lần, TTL 5 phút).
 * Tài khoản chưa bật 2FA được bỏ qua vì không có yếu tố thứ hai để chứng minh.
 */
export const RequireStepUp = (): MethodDecorator & ClassDecorator =>
  SetMetadata(REQUIRE_STEP_UP_KEY, true);

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): RequestUser => {
    const request = context.switchToHttp().getRequest<FastifyRequest & { user?: RequestUser }>();
    const user = request.user;
    if (!user) {
      throw new Error('CurrentUser dùng trên route chưa xác thực');
    }
    return user;
  },
);
