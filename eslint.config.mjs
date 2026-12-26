// Keep browser checks independent of Node globals and generated third-party code.
export default [
  {ignores: ['dist/packs/*/selection.js', 'tests/fixtures/**', 'tools/vendor/acorn/acorn.mjs']},
  {
    files: ['dist/**/*.{js,mjs}', 'tests/**/*.mjs', 'tools/**/*.mjs', 'eslint.config.mjs'],
    rules: {
      'array-callback-return': 'error',
      'getter-return': 'error',
      'no-async-promise-executor': 'error',
      'no-constant-binary-expression': 'error',
      'no-dupe-args': 'error',
      'no-dupe-class-members': 'error',
      'no-dupe-else-if': 'error',
      'no-dupe-keys': 'error',
      'no-duplicate-case': 'error',
      'no-duplicate-imports': 'error',
      'no-fallthrough': 'error',
      'no-import-assign': 'error',
      'no-loss-of-precision': 'error',
      'no-self-assign': 'error',
      'no-self-compare': 'error',
      'no-unexpected-multiline': 'error',
      'no-unneeded-ternary': 'error',
      'no-unreachable': 'error',
      'no-unsafe-finally': 'error',
      'no-unsafe-optional-chaining': 'error',
    },
  },
  {
    files: ['dist/**/*.{js,mjs}'],
    ignores: ['dist/assets/**', 'dist/data/**', 'dist/i18n/**'],
    rules: {
      'max-statements-per-line': ['error', {max: 5}],
      'no-trailing-spaces': 'error',
      'no-unused-vars': ['error', {args: 'none', ignoreRestSiblings: true}],
    },
  },
];
