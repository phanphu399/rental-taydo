import base from '@rental-taydo/config/eslint';

export default [
  {
    ignores: ['public/**', '.next/**', 'node_modules/**', '**/*.mjs'],
  },
  ...base,
  {
    files: ['**/*.{ts,tsx}'],
    rules: {
      // Next.js dùng JSX runtime mới; không cần import React.
    },
  },
];
