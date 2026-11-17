import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';

import { AuditModule } from '../audit/audit.module.js';
import { AccessTokenResolver } from '../common/security/access-token-resolver.js';
import { RateLimitService } from '../common/security/rate-limit.service.js';

import { AuthController } from './auth.controller.js';
import { AuthRepository } from './auth.repository.js';
import { AuthService } from './auth.service.js';
import { PasswordService } from './password.service.js';
import { SessionResolverService } from './session-resolver.service.js';

/**
 * `JwtModule.register({})` cố ý không cấu hình secret mặc định:
 * mỗi lần ký/verify đều truyền `secret` + `issuer` + `audience` tường minh
 * từ env đã validate, tránh trường hợp lẫn secret access/refresh.
 */
@Module({
  imports: [JwtModule.register({}), AuditModule],
  controllers: [AuthController],
  providers: [
    AuthRepository,
    AuthService,
    PasswordService,
    RateLimitService,
    SessionResolverService,
    { provide: AccessTokenResolver, useExisting: SessionResolverService },
  ],
  exports: [AuthService, AccessTokenResolver, AuthRepository, JwtModule],
})
export class AuthModule {}
