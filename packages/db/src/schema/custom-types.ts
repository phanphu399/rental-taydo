import { customType } from 'drizzle-orm/pg-core';

/**
 * PostGIS geography. Drizzle không có kiểu geography native ổn định,
 * nên khai báo custom type để giữ đúng DDL và tránh ORM tự sinh cột hình học.
 * Giá trị đọc/ghi ở tầng repository phải dùng SQL ST_* (xem geo/sql.ts).
 */
export const geographyPoint = customType<{ data: string; driverData: string }>({
  dataType() {
    return 'geography(Point,4326)';
  },
});

export const geographyMultiPolygon = customType<{ data: string; driverData: string }>({
  dataType() {
    return 'geography(MultiPolygon,4326)';
  },
});

export const tsvector = customType<{ data: string; driverData: string }>({
  dataType() {
    return 'tsvector';
  },
});

export const citext = customType<{ data: string; driverData: string }>({
  dataType() {
    return 'citext';
  },
});
