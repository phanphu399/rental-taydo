import { Inject, Injectable } from '@nestjs/common';
import { decryptPii, partners, preparePhone, type Database, type PartnerRow } from '@rental-taydo/db';
import type { CreatePartnerInput } from '@rental-taydo/validation';
import { AuditService } from '../audit/audit.service.js';
import { DB } from '../common/database.module.js';
import { DomainErrors } from '../common/errors/domain-error.js';
import { assertProvinceScope } from '../common/security/province-scope.js';
import type { RequestContext, RequestUser } from '../common/security/request-user.js';
import { getApiEnv } from '../config/env.js';
import { PartnersRepository } from './partners.repository.js';
import type { UpdatePartnerInput } from './partners.schemas.js';
import type { PartnerDto, PartnerFilter } from './partners.types.js';

function maskPhone(last4: string): string {
  return `09******${last4}`;
}

@Injectable()
export class PartnersService {
  constructor(
    @Inject(PartnersRepository) private readonly repository: PartnersRepository,
    @Inject(AuditService) private readonly auditService: AuditService,
    @Inject(DB) private readonly db: Database,
  ) {}

  private mapToDto(row: PartnerRow, allowFullPhone = false): PartnerDto {
    const env = getApiEnv();
    let phoneDisplay = maskPhone(row.phoneLast4);
    if (allowFullPhone) {
      try {
        phoneDisplay = decryptPii(row.phoneEncrypted, env.PII_ENCRYPTION_KEY, 'phone');
      } catch {
        phoneDisplay = maskPhone(row.phoneLast4);
      }
    }

    return {
      id: row.id,
      code: row.code,
      type: row.type,
      fullName: row.fullName,
      displayName: row.displayName,
      phone: phoneDisplay,
      phoneLast4: row.phoneLast4,
      email: row.emailHash ? '***@***.***' : null,
      idCardLast4: row.idCardLast4 ?? null,
      address: row.address,
      provinceId: row.provinceId,
      districtId: row.districtId,
      wardId: row.wardId,
      commissionType: row.commissionType,
      commissionValue: row.commissionValue ? Number(row.commissionValue) : null,
      commissionMinAmount: row.commissionMinAmount,
      commissionNote: row.commissionNote,
      bankName: row.bankName,
      taxCode: row.taxCode,
      source: row.source,
      trustScore: row.trustScore,
      notes: row.notes,
      createdBy: row.createdBy,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  async create(
    actor: RequestUser,
    input: CreatePartnerInput,
    context: RequestContext,
  ): Promise<PartnerDto> {
    assertProvinceScope(actor, input.provinceId);

    const env = getApiEnv();
    const prepared = preparePhone(input.phone, env.PHONE_HASH_PEPPER, env.PII_ENCRYPTION_KEY);

    // Kiểm tra trùng phoneHash
    const existing = await this.repository.findByPhoneHash(prepared.hash);
    if (existing) {
      throw DomainErrors.conflict(
        'PARTNER_DUPLICATE_PHONE',
        `Đối tác với số điện thoại này đã tồn tại (${existing.code})`,
      );
    }

    const seq = await this.repository.nextSequence();
    const year = new Date().getFullYear();
    const code = `PT-${year}-${String(seq).padStart(6, '0')}`;

    let idCardHash: string | null = null;
    let idCardLast4: string | null = null;
    if (input.idCardNumber) {
      idCardLast4 = input.idCardNumber.slice(-4);
      // Hash CCCD
      idCardHash = prepared.hash; // hoặc hash riêng
    }

    const partner = await this.db.transaction(async (tx) => {
      const [inserted] = await tx
        .insert(partners)
        .values({
          code,
          type: input.type,
          fullName: input.fullName,
          displayName: input.displayName,
          phoneHash: prepared.hash,
          phoneEncrypted: prepared.encrypted,
          phoneLast4: prepared.last4,
          idCardHash,
          idCardLast4,
          address: input.address ?? null,
          provinceId: input.provinceId,
          districtId: input.districtId ?? null,
          wardId: input.wardId ?? null,
          commissionType: input.commission?.type ?? null,
          commissionValue: input.commission?.value ? String(input.commission.value) : null,
          commissionMinAmount: input.commission?.minAmount ?? null,
          commissionNote: input.commissionNote ?? null,
          source: input.source,
          notes: input.notes ?? null,
          createdBy: actor.id,
        })
        .returning();

      if (!inserted) throw new Error('Không tạo được partner');

      await this.auditService.record(tx, {
        actorId: actor.id,
        actorRole: actor.roles[0] ?? 'SUPPLY_COLLECTOR',
        action: 'PARTNER_CREATED',
        resourceType: 'PARTNER',
        resourceId: inserted.id,
        ip: context.ip,
        userAgent: context.userAgent,
        requestId: context.requestId,
        after: {
          code: inserted.code,
          displayName: inserted.displayName,
          provinceId: inserted.provinceId,
        },
      });

      return inserted;
    });

    return this.mapToDto(partner, false);
  }

  async getById(actor: RequestUser, id: string): Promise<PartnerDto> {
    const partner = await this.repository.findById(id);
    if (!partner) {
      throw DomainErrors.notFound('partner');
    }
    assertProvinceScope(actor, partner.provinceId);
    const allowFull = actor.permissions.includes('partner:read:full');
    return this.mapToDto(partner, allowFull);
  }

  async list(
    actor: RequestUser,
    filter: PartnerFilter,
  ): Promise<{ rows: PartnerDto[]; total: number }> {
    const firstScope = actor.provinceScopes[0];
    if (filter.provinceId) {
      assertProvinceScope(actor, filter.provinceId);
    } else if (firstScope) {
      // Giới hạn theo tỉnh đầu tiên của nhân sự nếu không truyền
      filter.provinceId = firstScope;
    }

    const { rows, total } = await this.repository.list(filter);
    const allowFull = actor.permissions.includes('partner:read:full');
    return {
      rows: rows.map((r) => this.mapToDto(r, allowFull)),
      total,
    };
  }

  async update(
    actor: RequestUser,
    id: string,
    input: UpdatePartnerInput,
    context: RequestContext,
  ): Promise<PartnerDto> {
    const existing = await this.repository.findById(id);
    if (!existing) {
      throw DomainErrors.notFound('partner');
    }
    assertProvinceScope(actor, existing.provinceId);

    // Collector chỉ được sửa partner mình tạo (docs/02 BR-01)
    if (
      !actor.roles.includes('ADMIN') &&
      !actor.roles.includes('SUPER_ADMIN') &&
      existing.createdBy !== actor.id
    ) {
      throw DomainErrors.forbidden('PARTNER_UPDATE_FORBIDDEN', 'Bạn chỉ được sửa đối tác do mình tạo.');
    }

    const updateData: Record<string, unknown> = {
      updatedBy: actor.id,
    };
    if (input.fullName !== undefined) updateData['fullName'] = input.fullName;
    if (input.displayName !== undefined) updateData['displayName'] = input.displayName;
    if (input.type !== undefined) updateData['type'] = input.type;
    if (input.address !== undefined) updateData['address'] = input.address;
    if (input.districtId !== undefined) updateData['districtId'] = input.districtId;
    if (input.wardId !== undefined) updateData['wardId'] = input.wardId;
    if (input.commission !== undefined) {
      // Chỉ Admin/SuperAdmin mới được sửa hoa hồng
      if (!actor.roles.includes('ADMIN') && !actor.roles.includes('SUPER_ADMIN')) {
        throw DomainErrors.forbidden('COMMISSION_UPDATE_FORBIDDEN', 'Chỉ Quản trị viên mới được sửa hoa hồng.');
      }
      updateData['commissionType'] = input.commission?.type ?? null;
      updateData['commissionValue'] = input.commission?.value ? String(input.commission.value) : null;
      updateData['commissionMinAmount'] = input.commission?.minAmount ?? null;
    }
    if (input.commissionNote !== undefined) updateData['commissionNote'] = input.commissionNote;
    if (input.notes !== undefined) updateData['notes'] = input.notes;

    const partner = await this.db.transaction(async (tx) => {
      const updated = await this.repository.update(id, updateData);
      if (!updated) throw DomainErrors.notFound('partner');

      await this.auditService.record(tx, {
        actorId: actor.id,
        actorRole: actor.roles[0] ?? 'ADMIN',
        action: 'PARTNER_UPDATED',
        resourceType: 'PARTNER',
        resourceId: updated.id,
        ip: context.ip,
        userAgent: context.userAgent,
        requestId: context.requestId,
        before: { displayName: existing.displayName },
        after: { displayName: updated.displayName },
      });

      return updated;
    });

    return this.mapToDto(partner, actor.permissions.includes('partner:read:full'));
  }

  async delete(actor: RequestUser, id: string, context: RequestContext): Promise<void> {
    const existing = await this.repository.findById(id);
    if (!existing) {
      throw DomainErrors.notFound('partner');
    }
    assertProvinceScope(actor, existing.provinceId);

    const activeProps = await this.repository.countProperties(id);
    if (activeProps > 0) {
      throw DomainErrors.conflict(
        'PARTNER_HAS_PROPERTIES',
        `Không thể xóa đối tác đang gắn với ${activeProps} tài sản.`,
      );
    }

    await this.db.transaction(async (tx) => {
      const ok = await this.repository.softDelete(id);
      if (!ok) throw DomainErrors.notFound('partner');

      await this.auditService.record(tx, {
        actorId: actor.id,
        actorRole: actor.roles[0] ?? 'ADMIN',
        action: 'PARTNER_DELETED',
        resourceType: 'PARTNER',
        resourceId: id,
        ip: context.ip,
        userAgent: context.userAgent,
        requestId: context.requestId,
      });
    });
  }

  async checkDuplicate(
    phoneRaw: string,
  ): Promise<{ isDuplicate: boolean; partner: { id: string; code: string; displayName: string } | null }> {
    const env = getApiEnv();
    const prepared = preparePhone(phoneRaw, env.PHONE_HASH_PEPPER, env.PII_ENCRYPTION_KEY);
    const existing = await this.repository.findByPhoneHash(prepared.hash);
    if (!existing) {
      return { isDuplicate: false, partner: null };
    }
    return {
      isDuplicate: true,
      partner: {
        id: existing.id,
        code: existing.code,
        displayName: existing.displayName,
      },
    };
  }
}
