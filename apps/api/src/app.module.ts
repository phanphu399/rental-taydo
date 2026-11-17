import { Module } from '@nestjs/common';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';

import { AuditModule } from './audit/audit.module.js';
import { AuthModule } from './auth/auth.module.js';
import { DatabaseModule } from './common/database.module.js';
import { CsrfGuard } from './common/guards/csrf.guard.js';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard.js';
import { PermissionsGuard } from './common/guards/permissions.guard.js';
import { PoliciesGuard } from './common/guards/policies.guard.js';
import { RolesGuard } from './common/guards/roles.guard.js';
import { StepUpGuard } from './common/guards/step-up.guard.js';
import { PublicSerializationInterceptor } from './common/interceptors/public-serialization.interceptor.js';
import { GeoModule } from './geo/geo.module.js';
import { HealthModule } from './health/health.module.js';
import { LeadsModule } from './leads/leads.module.js';
import { ListingsModule } from './listings/listings.module.js';
import { MediaModule } from './media/media.module.js';
import { ModerationModule } from './moderation/moderation.module.js';
import { PartnersModule } from './partners/partners.module.js';
import { PropertiesModule } from './properties/properties.module.js';
import { UsersModule } from './users/users.module.js';

/**
 * Thứ tự guard QUAN TRỌNG: xác thực → role → permission → policy → CSRF.
 * Guard chạy theo thứ tự đăng ký; policy cần `request.user` nên phải sau JwtAuthGuard.
 */
@Module({
  imports: [
    DatabaseModule,
    HealthModule,
    AuditModule,
    AuthModule,
    UsersModule,
    GeoModule,
    PartnersModule,
    PropertiesModule,
    ListingsModule,
    ModerationModule,
    MediaModule,
    LeadsModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
    { provide: APP_GUARD, useClass: PoliciesGuard },
    { provide: APP_GUARD, useClass: CsrfGuard },
    { provide: APP_GUARD, useClass: StepUpGuard },
    { provide: APP_INTERCEPTOR, useClass: PublicSerializationInterceptor },
  ],
})
export class AppModule {}
