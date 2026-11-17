import { Inject, Injectable } from '@nestjs/common';
import { type Database, roles as rolesTable, userRoles, users } from '@rental-taydo/db';
import type { RoleCode } from '@rental-taydo/shared-types';
import { and, eq, sql } from 'drizzle-orm';

import { AuditService } from '../audit/audit.service.js';
import { AuthRepository } from '../auth/auth.repository.js';
import { PasswordService } from '../auth/password.service.js';
import { DB } from '../common/database.module.js';
import { DomainErrors } from '../common/errors/domain-error.js';
import type { RequestContext, RequestUser } from '../common/security/request-user.js';
import { hasPermission } from '../common/security/permissions.js';

import { UsersRepository } from './users.repository.js';
import type { UserDto, UserListFilters, UserListResult } from './users.types.js';

@Injectable()
export class UsersService {
  constructor(
    @Inject(UsersRepository) private readonly repository: UsersRepository,
    @Inject(AuthRepository) private readonly authRepository: AuthRepository,
    @Inject(PasswordService) private readonly passwords: PasswordService,
    @Inject(AuditService) private readonly audit: AuditService,
    @Inject(DB) private readonly db: Database,
  ) {}

  async list(filters: UserListFilters): Promise<UserListResult> {
    return this.repository.list(filters);
  }

  async getById(id: string): Promise<UserDto> {
    const user = await this.repository.findById(id);
    if (user === null) throw DomainErrors.notFound('user');
    return user;
  }

  async createUser(
    actor: RequestUser,
    input: {
      email: string;
      fullName: string;
      password: string;
      roleCode: RoleCode;
      provinceIds: string[];
    },
    meta: RequestContext,
  ): Promise<UserDto> {
    if (
      input.roleCode !== 'SUPPLY_COLLECTOR' &&
      !hasPermission(actor.roles, actor.permissions, ['role:assign'])
    ) {
      throw DomainErrors.userManageForbidden(
        'Chỉ Super Admin được tạo tài khoản với vai trò ngoài SUPPLY_COLLECTOR.',
      );
    }

    const existing = await this.repository.findByEmail(input.email);
    if (existing !== null) {
      throw DomainErrors.conflict('EMAIL_ALREADY_EXISTS', 'Email đã được sử dụng.');
    }

    const role = await this.repository.findRoleByCode(input.roleCode);
    if (role === null) throw DomainErrors.invalidRole();

    const passwordHash = await this.passwords.hash(input.password);

    const created = await this.db.transaction(async (tx) => {
      const row = await this.repository.createUser(tx, {
        email: input.email,
        fullName: input.fullName,
        passwordHash,
        roleId: role.id,
        grantedBy: actor.id,
        provinceIds: input.provinceIds,
      });
      await this.audit.record(tx, {
        actorId: actor.id,
        actorRole: actor.roles.join(',') || null,
        action: 'USER_CREATED',
        resourceType: 'USER',
        resourceId: row.id,
        targetUserId: row.id,
        reason: null,
        ip: meta.ip,
        userAgent: meta.userAgent,
        requestId: meta.requestId,
        before: null,
        after: { email: row.email, roleCode: role.code, provinceIds: input.provinceIds },
      });
      return row;
    });

    return this.getById(created.id);
  }

  async updateUser(
    actor: RequestUser,
    id: string,
    input: { fullName?: string; avatarUrl?: string | null },
    meta: RequestContext,
  ): Promise<UserDto> {
    const target = await this.getById(id);
    this.assertCanManage(actor, target);

    await this.db.transaction(async (tx) => {
      await this.repository.updateProfile(tx, id, input);
      await this.audit.record(tx, {
        actorId: actor.id,
        actorRole: actor.roles.join(',') || null,
        action: 'USER_UPDATED',
        resourceType: 'USER',
        resourceId: id,
        targetUserId: id,
        reason: null,
        ip: meta.ip,
        userAgent: meta.userAgent,
        requestId: meta.requestId,
        before: { fullName: target.fullName },
        after: { ...input },
      });
    });

    return this.getById(id);
  }

  async assignRole(
    actor: RequestUser,
    id: string,
    roleCode: RoleCode,
    meta: RequestContext,
  ): Promise<UserDto> {
    const target = await this.getById(id);
    this.assertCanManage(actor, target);

    if (roleCode === 'SUPER_ADMIN' && !actor.roles.includes('SUPER_ADMIN')) {
      throw DomainErrors.forbidden(
        'ROLE_ASSIGN_FORBIDDEN',
        'Chỉ Super Admin được cấp vai trò Super Admin.',
      );
    }

    const role = await this.repository.findRoleByCode(roleCode);
    if (role === null) throw DomainErrors.invalidRole();
    if (target.roles.includes(roleCode)) {
      throw DomainErrors.conflict('ROLE_ALREADY_ASSIGNED', 'Vai trò đã được gán cho tài khoản.');
    }

    await this.db.transaction(async (tx) => {
      await this.repository.assignRole(tx, {
        userId: id,
        roleId: role.id,
        grantedBy: actor.id,
      });
      await this.audit.record(tx, {
        actorId: actor.id,
        actorRole: actor.roles.join(',') || null,
        action: 'ROLE_ASSIGNED',
        resourceType: 'ROLE',
        resourceId: role.id,
        targetUserId: id,
        reason: `Gán vai trò ${roleCode} cho tài khoản nhân sự`,
        ip: meta.ip,
        userAgent: meta.userAgent,
        requestId: meta.requestId,
        before: { roles: target.roles },
        after: { roleCode },
      });
    });

    return this.getById(id);
  }

  async revokeRole(
    actor: RequestUser,
    id: string,
    roleCode: RoleCode,
    meta: RequestContext,
  ): Promise<UserDto> {
    const target = await this.getById(id);
    this.assertCanManage(actor, target);

    const role = await this.repository.findRoleByCode(roleCode);
    if (role === null) throw DomainErrors.invalidRole();
    if (!target.roles.includes(roleCode)) {
      throw DomainErrors.notFound('role');
    }
    if (roleCode === 'SUPER_ADMIN') {
      await this.assertNotLastSuperAdmin(id);
    }
    if (target.roles.length <= 1) {
      throw DomainErrors.forbidden(
        'ROLE_REVOKE_FORBIDDEN',
        'Không thể thu hồi vai trò cuối cùng của tài khoản.',
      );
    }

    await this.db.transaction(async (tx) => {
      await this.repository.revokeRole(tx, id, role.id);
      await this.audit.record(tx, {
        actorId: actor.id,
        actorRole: actor.roles.join(',') || null,
        action: 'ROLE_REVOKED',
        resourceType: 'ROLE',
        resourceId: role.id,
        targetUserId: id,
        reason: null,
        ip: meta.ip,
        userAgent: meta.userAgent,
        requestId: meta.requestId,
        before: { roleCode },
        after: { roles: target.roles.filter((code) => code !== roleCode) },
      });
    });

    return this.getById(id);
  }

  async replaceScopes(
    actor: RequestUser,
    id: string,
    provinceIds: readonly string[],
    meta: RequestContext,
  ): Promise<UserDto> {
    const target = await this.getById(id);
    this.assertCanManage(actor, target);

    await this.db.transaction(async (tx) => {
      await this.repository.replaceScopes(tx, id, provinceIds);
      await this.audit.record(tx, {
        actorId: actor.id,
        actorRole: actor.roles.join(',') || null,
        action: 'PROVINCE_SCOPE_CHANGED',
        resourceType: 'USER',
        resourceId: id,
        targetUserId: id,
        reason: null,
        ip: meta.ip,
        userAgent: meta.userAgent,
        requestId: meta.requestId,
        before: { provinceIds: target.provinceScopes },
        after: { provinceIds },
      });
    });

    return this.getById(id);
  }

  async deactivate(
    actor: RequestUser,
    id: string,
    justification: string | null,
    meta: RequestContext,
  ): Promise<UserDto> {
    const target = await this.getById(id);
    this.assertCanManage(actor, target);
    if (target.status === 'DEACTIVATED') {
      throw DomainErrors.conflict('USER_ALREADY_DEACTIVATED', 'Tài khoản đã bị vô hiệu hóa.');
    }
    if (target.roles.includes('SUPER_ADMIN')) {
      await this.assertNotLastSuperAdmin(id);
    }

    await this.db.transaction(async (tx) => {
      await this.repository.setStatus(tx, id, 'DEACTIVATED', true);
      await this.authRepository.revokeAllSessions(tx, id);
      await this.repository.bumpTokenVersion(tx, id);
      await this.audit.record(tx, {
        actorId: actor.id,
        actorRole: actor.roles.join(',') || null,
        action: 'USER_SUSPENDED',
        resourceType: 'USER',
        resourceId: id,
        targetUserId: id,
        reason: justification ?? 'Vô hiệu hóa tài khoản nhân sự',
        ip: meta.ip,
        userAgent: meta.userAgent,
        requestId: meta.requestId,
        before: { status: target.status },
        after: { status: 'DEACTIVATED' },
      });
    });

    return this.getById(id);
  }

  async reactivate(
    actor: RequestUser,
    id: string,
    meta: RequestContext,
  ): Promise<UserDto> {
    const target = await this.getById(id);
    this.assertCanManage(actor, target);
    if (target.status === 'ACTIVE') {
      throw DomainErrors.conflict('USER_ALREADY_ACTIVE', 'Tài khoản đang hoạt động.');
    }

    await this.db.transaction(async (tx) => {
      await this.repository.setStatus(tx, id, 'ACTIVE', true);
      await this.audit.record(tx, {
        actorId: actor.id,
        actorRole: actor.roles.join(',') || null,
        action: 'USER_REACTIVATED',
        resourceType: 'USER',
        resourceId: id,
        targetUserId: id,
        reason: 'Kích hoạt lại tài khoản nhân sự',
        ip: meta.ip,
        userAgent: meta.userAgent,
        requestId: meta.requestId,
        before: { status: target.status },
        after: { status: 'ACTIVE' },
      });
    });

    return this.getById(id);
  }

  async revokeSessions(
    actor: RequestUser,
    id: string,
    meta: RequestContext,
  ): Promise<{ revoked: number }> {
    const target = await this.getById(id);
    this.assertCanManage(actor, target);

    const activeSessions = await this.authRepository.listUserSessions(id);

    await this.db.transaction(async (tx) => {
      await this.authRepository.revokeAllSessions(tx, id);
      await this.repository.bumpTokenVersion(tx, id);
      await this.audit.record(tx, {
        actorId: actor.id,
        actorRole: actor.roles.join(',') || null,
        action: 'USER_UPDATED',
        resourceType: 'USER',
        resourceId: id,
        targetUserId: id,
        reason: 'Quản trị viên thu hồi toàn bộ phiên của nhân sự',
        ip: meta.ip,
        userAgent: meta.userAgent,
        requestId: meta.requestId,
        before: null,
        after: { sessionsRevoked: true },
      });
    });

    return { revoked: activeSessions.length };
  }

  /** Không tự sửa chính mình; Admin không được chạm Super Admin (docs/02 mục 8.2). */
  private assertCanManage(actor: RequestUser, target: UserDto): void {
    if (actor.id === target.id) {
      throw DomainErrors.userManageForbidden('Không thể tự thay đổi tài khoản của chính mình.');
    }
    if (target.roles.includes('SUPER_ADMIN') && !actor.roles.includes('SUPER_ADMIN')) {
      throw DomainErrors.userManageForbidden('Chỉ Super Admin được quản lý tài khoản Super Admin.');
    }
  }

  private async assertNotLastSuperAdmin(userId: string): Promise<void> {
    const rows = await this.db
      .select({ total: sql<number>`count(*)::int` })
      .from(userRoles)
      .innerJoin(rolesTable, eq(rolesTable.id, userRoles.roleId))
      .innerJoin(users, eq(users.id, userRoles.userId))
      .where(
        and(
          eq(rolesTable.code, 'SUPER_ADMIN'),
          eq(users.status, 'ACTIVE'),
          sql`${users.deletedAt} IS NULL`,
        ),
      );
    const total = rows[0]?.total ?? 0;
    if (total <= 1) {
      const target = await this.repository.findById(userId);
      if (target?.roles.includes('SUPER_ADMIN') === true) {
        throw DomainErrors.forbidden(
          'LAST_SUPER_ADMIN_FORBIDDEN',
          'Không thể thu hồi quyền của Super Admin hoạt động cuối cùng.',
        );
      }
    }
  }
}
