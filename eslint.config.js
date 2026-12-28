import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';

export default [
  { ignores: ['build', 'coverage', '.claude', 'docs', 'resume'] },
  js.configs.recommended,
  {
    files: ['src/**/*.{js,jsx}'],
    languageOptions: { globals: globals.browser, parserOptions: { ecmaFeatures: { jsx: true } } },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none', ignoreRestSiblings: true, varsIgnorePattern: '^React$' }],
      'preserve-caught-error': 'off',
    },
  },
  { files: ['src/**/*.test.{js,jsx}', 'src/setupTests.js', 'src/testUtils/*.js'], languageOptions: { globals: { ...globals.vitest, ...globals.node } } },
  { files: ['*.config.js'], languageOptions: { globals: globals.node } },
];
