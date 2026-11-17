/**
 * Xuất `apps/api/openapi.json` để `packages/api-client` sinh kiểu.
 *
 *   pnpm --filter @rental-taydo/api openapi:generate
 *   pnpm --filter @rental-taydo/api-client generate
 */
import { writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { openApiDocument } from '../src/openapi.js';

const here = dirname(fileURLToPath(import.meta.url));
const target = join(here, '..', 'openapi.json');

await writeFile(target, `${JSON.stringify(openApiDocument, null, 2)}\n`, 'utf8');
process.stdout.write(`Đã ghi ${target}\n`);
