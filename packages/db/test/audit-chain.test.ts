import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type postgres from 'postgres';

import { AUDIT_CHAIN_VIOLATIONS_SQL } from '../scripts/audit-chain.js';
import { createScriptClient, databaseUrl, loadEnv } from '../scripts/shared.js';

/**
 * Kiểm chứng câu SQL của `pnpm audit:verify` trên một bảng `audit_logs` tạm.
 * Bảng tạm luôn được ưu tiên trong `search_path`, nên không đụng dữ liệu thật.
 */
let sql: postgres.Sql<Record<string, never>>;

async function violations(): Promise<number> {
  const rows = await sql.unsafe<{ violations: number }[]>(AUDIT_CHAIN_VIOLATIONS_SQL);
  return rows[0]?.violations ?? 0;
}

const HASH_EXPRESSION = `
  encode(
    digest(
      prev_hash || '|' ||
      action::text || '|' ||
      COALESCE(actor_id::text, '') || '|' ||
      resource_type || '|' ||
      COALESCE(resource_id::text, '') || '|' ||
      COALESCE(reason, '') || '|' ||
      created_at::text,
      'sha256'
    ),
    'hex'
  )
`;

beforeAll(async () => {
  loadEnv();
  sql = createScriptClient(databaseUrl());
  await sql.unsafe(`
    CREATE TEMP TABLE audit_logs (
      id uuid PRIMARY KEY,
      prev_hash char(64),
      entry_hash char(64) NOT NULL,
      action text NOT NULL,
      actor_id uuid,
      resource_type text NOT NULL,
      resource_id uuid,
      reason text,
      created_at timestamptz NOT NULL
    )
  `);
  await sql.unsafe(`
    INSERT INTO audit_logs (id, entry_hash, action, actor_id, resource_type, resource_id, reason, created_at)
    VALUES
      (gen_random_uuid(), '', 'AUTH_LOGIN', NULL, 'USER', NULL, 'audit-chain-first', now() - interval '1 minute'),
      (gen_random_uuid(), '', 'AUTH_LOGIN', NULL, 'USER', NULL, 'audit-chain-second', now())
  `);
  await sql.unsafe(`
    UPDATE audit_logs
    SET prev_hash = repeat('0', 64)
    WHERE reason = 'audit-chain-first'
  `);
  await sql.unsafe(`
    UPDATE audit_logs
    SET entry_hash = ${HASH_EXPRESSION}
    WHERE reason = 'audit-chain-first'
  `);
  await sql.unsafe(`
    UPDATE audit_logs
    SET prev_hash = (
      SELECT entry_hash FROM audit_logs WHERE reason = 'audit-chain-first'
    )
    WHERE reason = 'audit-chain-second'
  `);
  await sql.unsafe(`
    UPDATE audit_logs
    SET entry_hash = ${HASH_EXPRESSION}
    WHERE reason = 'audit-chain-second'
  `);
});

afterAll(async () => {
  await sql.unsafe('DROP TABLE IF EXISTS pg_temp.audit_logs');
  await sql.end({ timeout: 5 });
});

describe('audit chain verification SQL', () => {
  it('chuỗi hợp lệ cho 0 vi phạm', async () => {
    await expect(violations()).resolves.toBe(0);
  });

  it('phát hiện nội dung bị sửa mà hash không đổi', async () => {
    await sql.unsafe(`
      UPDATE audit_logs SET reason = 'tampered' WHERE reason = 'audit-chain-second'
    `);
    try {
      await expect(violations()).resolves.toBe(1);
    } finally {
      await sql.unsafe(`
        UPDATE audit_logs
        SET reason = 'audit-chain-second',
            entry_hash = ${HASH_EXPRESSION}
        WHERE reason = 'tampered'
      `);
    }
  });

  it('phát hiện liên kết prev_hash bị đứt', async () => {
    await sql.unsafe(`
      UPDATE audit_logs
      SET prev_hash = repeat('f', 64)
      WHERE reason = 'audit-chain-second'
    `);
    try {
      await expect(violations()).resolves.toBe(1);
    } finally {
      await sql.unsafe(`
        UPDATE audit_logs
        SET prev_hash = (
          SELECT entry_hash FROM audit_logs WHERE reason = 'audit-chain-first'
        )
        WHERE reason = 'audit-chain-second'
      `);
    }
  });
});
