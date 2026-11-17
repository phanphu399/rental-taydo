import base from '@rental-taydo/config/eslint';

export default [
  ...base,
  {
    files: ['**/*.{ts,tsx}'],
    rules: {
      // Next.js dùng JSX runtime mới; không cần import React.
    },
  },
];
