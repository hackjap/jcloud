module.exports = [
  // 모든 JS/TS 파일에 TS 파서를 적용하여 파싱 불일치 방지
  {
    files: ['**/*.{ts,tsx,js,jsx}'],
    languageOptions: {
      parser: require('@typescript-eslint/parser'),
      parserOptions: {
        ecmaVersion: 2020,
        sourceType: 'module',
      },
      globals: {
        window: 'readonly',
        document: 'readonly',
        navigator: 'readonly',
        console: 'readonly',
        global: 'readonly',
        JSX: 'readonly',
      },
    },
    plugins: {
      '@typescript-eslint': require('@typescript-eslint/eslint-plugin'),
      'react-hooks': require('eslint-plugin-react-hooks'),
      'react-refresh': require('eslint-plugin-react-refresh'),
    },
    rules: {
      'prefer-const': 'error',
      'no-var': 'error',
      // TS에서 권장 규칙
      '@typescript-eslint/no-unused-vars': 'warn',
      // React 관련
      'react-hooks/rules-of-hooks': 'error',
      'react-refresh/only-export-components': 'warn',
    },
  },
  {
    ignores: ['dist', 'node_modules', 'build', '.next', '.turbo'],
  },
];
