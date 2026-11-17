import { Inject, Injectable } from '@nestjs/common';
import {
  type Database,
  roles as rolesTable,
  userProvinceScopes,
  userRoles,
  users,
  type UserRow,
} from '@rental-taydo/db';
import type { RoleCode, UserStatus } from '@rental-taydo/shared-types';
import { and, asc, desc, eq, ilike, inArray, isNull, or, sql, type SQL } from 'drizzle-orm';

import { DB, type DbTransaction } from '../common/database.module.js';
import { DomainErrors } from '../common/errors/domain-error.js';

import type { UserDto, UserListFilters, UserListResult } from './users.types.js';

interface UserWithRoles {
  readonly user: UserRow;
  readonly roleCode: string | null;
}

@Injectable()
export class UsersRepository {
  constructor(@Inject(DB) private readonly db: Database) {}

  async list(filters: UserListFilters): Promise<UserListResult> {
    const conditions: SQL[] = [isNull(users.deletedAt)];
    if (filters.status !== undefined) conditions.push(eq(users.status, filters.status));
    if (filters.search !== undefined) {
      const pattern = `%${filters.search}%`;
      const search = or(ilike(users.email, pattern), ilike(users.fullName, pattern));
      if (search !== undefined) conditions.push(search);
    }

    let idFilter: string[] | null = null;
    if (filters.role !== undefined) {
      idFilter = await this.userIdsWithRole(filters.role);
      if (idFilter.length === 0) return { rows: [], total: 0 };
      conditions.push(inArray(users.id, idFilter));
    }

    const where = and(...conditions);
    const offset = (filters.page - 1) * filters.pageSize;

    const [rows, totals] = await Promise.all([
      this.db
        .select()
        .from(users)
        .where(where)
        .orderBy(desc(users.createdAt), asc(users.id))
        .limit(filters.pageSize)
        .offset(offset),
      this.db.select({ total: sql<number>`count(*)::int` }).from(users).where(where),
    ]);

    const ids = rows.map((row) => row.id);
    const [roleRows, scopeRows] = await Promise.all([
      ids.length === 0 ? Promise.resolve([]) : this.rolesForUsers(ids),
      ids.length === 0 ? Promise.resolve([]) : this.scopesForUsers(ids),
    ]);

    return {
      rows: rows.map((row) => this.toDto(row, roleRows, scopeRows)),
      total: totals[0]?.total ?? 0,
    };
  }

  async findById(id: string): Promise<UserDto | null> {
    const rows = await this.db
      .select()
      .from(users)
      .where(and(eq(users.id, id), isNull(users.deletedAt)));
    const user = rows[0];
    if (user === undefined) return null;
    const [roleRows, scopeRows] = await Promise.all([
      this.rolesForUsers([user.id]),
      this.scopesForUsers([user.id]),
    ]);
    return this.toDto(user, roleRows, scopeRows);
  }

  async findByEmail(email: string): Promise<UserDto | null> {
    const rows = await this.db
      .select()
      .from(users)
      .where(and(eq(users.email, email.toLowerCase()), isNull(users.deletedAt)));
    const user = rows[0];
    if (user === undefined) return null;
    return this.findById(user.id);
  }

  async findRoleByCode(code: RoleCode): Promise<{ id: string; code: string } | null> {
    const rows = await this.db
      .select({ id: rolesTable.id, code: rolesTable.code })
      .from(rolesTable)
      .where(eq(rolesTable.code, code));
    return rows[0] ?? null;
  }

  async createUser(
    tx: DbTransaction,
    input: {
      email: string;
      fullName: string;
      passwordHash: string;
      roleId: string;
      grantedBy: string;
      provinceIds: readonly string[];
    },
  ): Promise<UserRow> {
    const inserted = await tx
      .insert(users)
      .values({
        email: input.email,
        fullName: input.fullName,
        passwordHash: input.passwordHash,
        mustChangePassword: true,
      })
      .returning();
    const user = inserted[0];
    if (user === undefined) {
      throw DomainErrors.internal('USER_CREATE_FAILED', 'Không tạo được tài khoản.');
    }
    await tx.insert(userRoles).values({
      userId: user.id,
      roleId: input.roleId,
      grantedBy: input.grantedBy,
    });
    if (input.provinceIds.length > 0) {
      await tx.insert(userProvinceScopes).values(
        input.provinceIds.map((provinceId) => ({ userId: user.id, provinceId })),
      );
    }
    return user;
  }

  async updateProfile(
    tx: DbTransaction,
    id: string,
    patch: { fullName?: string; avatarUrl?: string | null },
  ): Promise<void> {
    await tx
      .update(users)
      .set({ ...patch, updatedAt: new Date() })
      .where(eq(users.id, id));
  }

  async setStatus(
    tx: DbTransaction,
    id: string,
    status: UserStatus,
    unlock: boolean,
  ): Promise<void> {
    await tx
      .update(users)
      .set({
        status,
        updatedAt: new Date(),
        ...(unlock ? { failedLoginCount: 0, lockedUntil: null } : {}),
      })
      .where(eq(users.id, id));
  }

  async hasRole(userId: string, roleId: string): Promise<boolean> {
    const rows = await this.db
      .select({ userId: userRoles.userId })
      .from(userRoles)
      .where(and(eq(userRoles.userId, userId), eq(userRoles.roleId, roleId)));
    return rows.length > 0;
  }

  async assignRole(
    tx: DbTransaction,
    input: { userId: string; roleId: string; grantedBy: string },
  ): Promise<void> {
    await tx
      .insert(userRoles)
      .values({ userId: input.userId, roleId: input.roleId, grantedBy: input.grantedBy })
      .onConflictDoNothing();
  }

  async revokeRole(tx: DbTransaction, userId: string, roleId: string): Promise<void> {
    await tx
      .delete(userRoles)
      .where(and(eq(userRoles.userId, userId), eq(userRoles.roleId, roleId)));
  }

  async countRoles(userId: string): Promise<number> {
    const rows = await this.db
      .select({ total: sql<number>`count(*)::int` })
      .from(userRoles)
      .where(eq(userRoles.userId, userId));
    return rows[0]?.total ?? 0;
  }

  async replaceScopes(
    tx: DbTransaction,
    userId: string,
    provinceIds: readonly string[],
  ): Promise<void> {
    await tx.delete(userProvinceScopes).where(eq(userProvinceScopes.userId, userId));
    if (provinceIds.length > 0) {
      await tx
        .insert(userProvinceScopes)
        .values(provinceIds.map((provinceId) => ({ userId, provinceId })));
    }
  }

  async listScopes(userId: string): Promise<string[]> {
    const rows = await this.db
      .select({ provinceId: userProvinceScopes.provinceId })
      .from(userProvinceScopes)
      .where(eq(userProvinceScopes.userId, userId));
    return rows.map((row) => row.provinceId);
  }

  async bumpTokenVersion(tx: DbTransaction, userId: string): Promise<void> {
    await tx
      .update(users)
      .set({ tokenVersion: sql`${users.tokenVersion} + 1`, updatedAt: new Date() })
      .where(eq(users.id, userId));
  }

  private async userIdsWithRole(role: RoleCode): Promise<string[]> {
    const rows = await this.db
      .select({ userId: userRoles.userId })
      .from(userRoles)
      .innerJoin(rolesTable, eq(rolesTable.id, userRoles.roleId))
      .where(eq(rolesTable.code, role));
    return rows.map((row) => row.userId);
  }

  private async rolesForUsers(ids: readonly string[]): Promise<UserWithRoles[]> {
    const rows = await this.db
      .select({ user: users, roleCode: rolesTable.code })
      .from(users)
      .leftJoin(userRoles, eq(userRoles.userId, users.id))
      .leftJoin(rolesTable, eq(rolesTable.id, userRoles.roleId))
      .where(inArray(users.id, [...ids]));
    return rows;
  }

  private async scopesForUsers(
    ids: readonly string[],
  ): Promise<Array<{ userId: string; provinceId: string }>> {
    return this.db
      .select({ userId: userProvinceScopes.userId, provinceId: userProvinceScopes.provinceId })
      .from(userProvinceScopes)
      .where(inArray(userProvinceScopes.userId, [...ids]));
  }

  private toDto(
    user: UserRow,
    roleRows: UserWithRoles[],
    scopeRows: Array<{ userId: string; provinceId: string }>,
  ): UserDto {
    const roleSet = new Set<RoleCode>();
    for (const row of roleRows) {
      if (row.user.id === user.id && row.roleCode !== null) {
        roleSet.add(row.roleCode as RoleCode);
      }
    }
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      status: user.status,
      roles: [...roleSet],
      provinceScopes: scopeRows
        .filter((scope) => scope.userId === user.id)
        .map((scope) => scope.provinceId),
      twoFactorEnabled: user.twoFactorEnabled,
      mustChangePassword: user.mustChangePassword,
      failedLoginCount: user.failedLoginCount,
      lockedUntil: user.lockedUntil?.toISOString() ?? null,
      lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
    };
  }
}
