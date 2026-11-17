/**
 * Câu SQL kiểm tra toàn vẹn chuỗi hash của `audit_logs` (docs/03 mục 11, 14.3 V-07).
 *
 * Tách thành hằng số để dùng chung giữa CLI `pnpm audit:verify` và test.
 * Trả về đúng một dòng `{ violations: number }`; 0 nghĩa là chuỗi liền mạch và
 * mọi `entry_hash` khớp payload mà trigger `compute_audit_entry_hash()` đã dùng.
 *
 * Không nội suy tham số: câu lệnh chỉ đọc, chạy trên toàn bảng.
 */
export const AUDIT_CHAIN_VIOLATIONS_SQL = `
WITH ordered AS (
  SELECT
    id,
    prev_hash,
    entry_hash,
    lag(entry_hash) OVER (ORDER BY created_at ASC, id ASC) AS expected_prev,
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
    ) AS expected_hash
  FROM audit_logs
)
SELECT count(*)::int AS violations
FROM ordered
WHERE prev_hash <> COALESCE(expected_prev, repeat('0', 64))
   OR entry_hash <> expected_hash
`;
