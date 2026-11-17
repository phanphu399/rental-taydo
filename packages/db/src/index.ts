/**
 * @rental-taydo/db — schema Drizzle, tiện ích PostGIS và mã hóa PII.
 *
 * Lưu ý: package này KHÔNG tự kết nối DB khi import.
 * Chỉ `getDbClient()`/`createDbClient()` mới mở kết nối.
 */
export * from './schema/index.js';
export * from './geo/coordinates.js';
export * from './geo/obfuscation.js';
export * from './crypto/pii.js';
export * from './crypto/phone.js';
export {
  createDbClient,
  getDbClient,
  closeDbClient,
  schema,
  type Database,
  type DbClient,
  type DbClientOptions,
} from './client.js';
