import tseslint from 'typescript-eslint';

/**
 * Cấu hình ESLint nền cho toàn bộ monorepo rental-taydo.
 * Luật bắt buộc từ AGENTS.md:
 *  - cấm `any` tường minh
 *  - cấm import chéo từ packages/* sang apps/*
 */
export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/.next/**',
      '**/coverage/**',
      '**/.turbo/**',
      '**/*.d.ts',
      '**/next-env.d.ts',
    ],
  },
  ...tseslint.configs.recommended,
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      'no-console': ['error', { allow: ['info', 'warn', 'error'] }],
      eqeqeq: ['error', 'smart'],
      'prefer-const': 'error',
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/apps/*', '@rental-taydo/web', '@rental-taydo/admin'],
              message: 'packages/* không được phụ thuộc vào apps/* (AGENTS.md mục 4.1).',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['**/scripts/**/*.ts', '**/*.config.{ts,mjs,js}', '**/seed/**/*.ts'],
    rules: {
      'no-console': 'off',
    },
  },
);
