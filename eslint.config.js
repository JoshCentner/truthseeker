// @ts-check
import tsParser from '@typescript-eslint/parser';
import tsPlugin from '@typescript-eslint/eslint-plugin';

export default [
  {
    files: ['src/**/*.ts'],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        sourceType: 'module',
      },
    },
    plugins: {
      '@typescript-eslint': tsPlugin,
    },
    rules: {
      // Determinism discipline (research.md §2): the engine's only inputs are the
      // ledger's own fields. These built-ins are the two realistic ways a "pure"
      // function silently stops being pure.
      'no-restricted-syntax': [
        'error',
        {
          selector: "CallExpression[callee.object.name='Date'][callee.property.name='now']",
          message: 'Date.now() is non-deterministic. The engine may only read fields supplied on the ledger.',
        },
        {
          selector: "NewExpression[callee.name='Date'][arguments.length=0]",
          message: 'new Date() with no arguments is non-deterministic. Read a timestamp field from the ledger instead.',
        },
        {
          selector: "CallExpression[callee.object.name='Math'][callee.property.name='random']",
          message: 'Math.random() is non-deterministic and forbidden anywhere in the engine core.',
        },
      ],
    },
  },
  {
    // 005/F-17: the site generator carries the same determinism requirement as the
    // engine (FR-030), for the same reason — if regenerating the site produces a
    // noisy diff, nobody reviews it. The single permitted exception is the
    // stamped generation timestamp, which carries an explicit disable and a
    // stated reason at its call site.
    files: ['src-data/**/*.ts'],
    ignores: ['src-data/tests/**'],
    languageOptions: {
      parser: tsParser,
      parserOptions: { sourceType: 'module' },
    },
    plugins: {
      '@typescript-eslint': tsPlugin,
    },
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "CallExpression[callee.object.name='Math'][callee.property.name='random']",
          message: 'Math.random() would make generated pages differ between runs.',
        },
        {
          selector: "NewExpression[callee.name='Date'][arguments.length=0]",
          message: 'new Date() with no arguments is non-deterministic. Take the time from RenderOptions.generatedAt.',
        },
      ],
    },
  },
  {
    // The checks, rules and step list decide things, so they carry the engine's determinism rule.
    // log.ts is the exception by nature: it records when things happened.
    files: ['src-process/**/*.ts'],
    ignores: ['src-process/tests/**', 'src-process/log.ts'],
    languageOptions: {
      parser: tsParser,
      parserOptions: { sourceType: 'module' },
    },
    plugins: {
      '@typescript-eslint': tsPlugin,
    },
    rules: {
      'no-restricted-syntax': [
        'error',
        { selector: "CallExpression[callee.object.name='Date'][callee.property.name='now']", message: 'A check must give the same answer every time.' },
        { selector: "NewExpression[callee.name='Date'][arguments.length=0]", message: 'A check must give the same answer every time.' },
        { selector: "CallExpression[callee.object.name='Math'][callee.property.name='random']", message: 'A check must give the same answer every time.' },
      ],
    },
  },
  {
    ignores: ['dist/**', 'node_modules/**', 'tests/**'],
  },
];
