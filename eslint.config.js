import js from '@eslint/js';
import { createRequire } from 'node:module';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import storybook from 'eslint-plugin-storybook';
import tseslint from 'typescript-eslint';
import globals from 'globals';

const require = createRequire(import.meta.url);
const localRules = require('./eslint-local-rules.cjs');

const localRulesPlugin = {
  rules: localRules,
};

export default tseslint.config(
  {
    ignores: [
      'vitest.config.ts',
      'dist',
      'node_modules',
      'storybook-static',
      'vite.config.ts',
      '.template',
      '.storybook',
      '.claude/worktrees/**',
      'coverage',
      'eslint-local-rules.cjs',
      'eslint.config.js',
      'stylelint-local-rules.mjs',
      'stylelint.config.cjs',
      'svgr.config.cjs',
      'chromatic.config.cjs',
      'commitlint.config.js',
      '.agents/skills/*',
      '.claude/worktrees/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.ts', '**/*.tsx'],
    plugins: {
      react,
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
      storybook,
      'local-rules': localRulesPlugin,
    },
    languageOptions: {
      globals: { ...globals.browser },
      parserOptions: {
        project: ['./tsconfig.json', './tsconfig.node.json', './tsconfig.eslint.json'],
        tsconfigRootDir: import.meta.dirname,
        ecmaVersion: 'latest',
        sourceType: 'module',
        ecmaFeatures: { jsx: true },
      },
    },
    settings: {
      react: {
        version: 'detect',
      },
      linkComponents: [{ name: 'Link', linkAttribute: ['href'] }],
    },
    rules: {
      ...react.configs.recommended.rules,
      ...react.configs['jsx-runtime'].rules,
      ...reactHooks.configs.recommended.rules,
      'react/button-has-type': 'error',
      'local-rules/no-deprecated-text-variants': 'error',
      'local-rules/no-deprecated-link-variants': 'error',
      'local-rules/no-equals-word-string': 'warn',
      'local-rules/no-faker-import': 'error',
      'react-refresh/only-export-components': 'off',
      'react/boolean-prop-naming': [
        'warn',
        {
          rule: '^(is|has|should)[A-Z]([A-Za-z0-9]?)+',
          message: 'Boolean props should be named with is/has/should prefix',
          validateNested: true,
        },
      ],
      'require-await': 'warn',
      // Bare specifiers stay external in dist, so a root import here makes every consumer
      // load all of date-fns (and date-fns-tz's root pulls the date-fns root in with it).
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          paths: ['date-fns', 'date-fns/locale', 'date-fns-tz'].map((name) => ({
            name,
            allowTypeImports: true,
            message:
              "Import from a subpath instead, e.g. 'date-fns/format', 'date-fns/locale/en-US' or 'date-fns-tz/toZonedTime'.",
          })),
        },
      ],
      '@typescript-eslint/no-floating-promises': 'error',
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          args: 'all',
          argsIgnorePattern: '^_',
          caughtErrors: 'all',
          caughtErrorsIgnorePattern: '^_',
          destructuredArrayIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          ignoreRestSiblings: true,
        },
      ],
    },
  },
  {
    // Published as `@phillips/seldon/types`; consumers import it to avoid loading the library.
    files: ['src/types/commonTypes.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'ImportDeclaration, ExportAllDeclaration, ExportNamedDeclaration[source]',
          message: 'src/types/commonTypes.ts is published as @phillips/seldon/types and must not import anything.',
        },
      ],
    },
  },
  storybook.configs['flat/recommended'],
  {
    files: ['**/*.stories.tsx', '**/*.test.tsx', '**/*.test.ts'],
    rules: {
      'local-rules/no-deprecated-text-variants': 'off',
      // Tests and stories are not published, so the date-fns root imports cost consumers nothing.
      '@typescript-eslint/no-restricted-imports': 'off',
    },
  },
);
