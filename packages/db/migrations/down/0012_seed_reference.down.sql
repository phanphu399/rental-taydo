-- Rollback 0012 — xóa reference data (chỉ dữ liệu hệ thống, không đụng demo)
DELETE FROM landmarks
WHERE id::text LIKE '01910000-0003-%';

DELETE FROM wards
WHERE id::text LIKE '01910000-0002-%';

DELETE FROM districts
WHERE id::text LIKE '01910000-0001-%';

DELETE FROM provinces
WHERE id::text LIKE '01910000-0000-%';

DELETE FROM roles
WHERE id::text LIKE '01910000-0004-%';
