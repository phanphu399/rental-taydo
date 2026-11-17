import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

/**
 * NestJS DI cần `emitDecoratorMetadata`; esbuild mặc định của Vitest không sinh metadata
 * nên dùng SWC cho test. Build thật vẫn do `tsc` đảm nhiệm.
 */
export default defineConfig({
  plugins: [
    swc.vite({
      jsc: {
        target: 'es2022',
        parser: { syntax: 'typescript', decorators: true, dynamicImport: true },
        transform: { legacyDecorator: true, decoratorMetadata: true },
      },
      module: { type: 'es6' },
    }),
  ],
  test: {
    include: ['test/**/*.test.ts', 'test/**/*.spec.ts'],
    environment: 'node',
    testTimeout: 60_000,
    hookTimeout: 120_000,
    // Integration test dùng chung DB dev; chạy tuần tự để tránh tranh chấp session/audit.
    fileParallelism: false,
    pool: 'forks',
  },
});
