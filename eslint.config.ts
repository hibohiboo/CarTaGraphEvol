import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';
import cartagraph from './eslint-rules/index.ts';

export default defineConfig(
  { ignores: ['dist/**', 'node_modules/**'] },
  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    plugins: { cartagraph },
    rules: {
      'cartagraph/no-repo-literal': 'error',
    },
  },
  {
    // リポジトリ名を書いてよい唯一の場所と、ルール自身とそのテスト
    files: [
      'src/config.ts',
      'eslint-rules/no-repo-literal.ts',
      'eslint-rules/no-repo-literal.test.ts',
    ],
    rules: { 'cartagraph/no-repo-literal': 'off' },
  },
  {
    files: ['**/*.js', '**/*.mjs'],
    extends: [tseslint.configs.disableTypeChecked],
  },
);
