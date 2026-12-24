// ESLint flat config.
//
// Replaces .eslintrc.json, which had stopped being read at all. Two things
// changed underneath it: ESLint 9 looks for eslint.config.* and ignores
// .eslintrc.json unless ESLINT_USE_FLAT_CONFIG=false, and Next 16 removed the
// `next lint` command, so `npm run lint` was failing with
// "Invalid project directory provided, no such directory: .../lint" - it was
// parsing the word "lint" as a path. Linting had been silently dead.
//
// eslint-config-next 16 ships flat-config arrays, so they spread directly; there
// is no need for FlatCompat.

import coreWebVitals from 'eslint-config-next/core-web-vitals'
import nextTypescript from 'eslint-config-next/typescript'

export default [
  ...coreWebVitals,
  ...nextTypescript,

  {
    ignores: [
      '.next/**',
      'out/**',
      'build/**',
      'coverage/**',
      'playwright-report/**',
      'test-results/**',
      'next-env.d.ts',
      // Generated at build time and served as-is.
      'public/sw.js',
    ],
  },

  {
    // Started by Node as they are, without a build step.
    files: ['tests/e2e/*.js'],
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },

  {
    // Carried over from .eslintrc.json unchanged. These are warnings rather than
    // errors on purpose: the codebase predates the config, and turning them into
    // errors would make CI red on ~200 files that have nothing to do with the
    // change being reviewed. Warnings still surface in the editor.
    rules: {
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/no-empty-object-type': 'off',
      'react/no-unescaped-entities': 'off',
      'prefer-const': 'warn',
      '@next/next/no-img-element': 'warn',
      'react-hooks/exhaustive-deps': 'warn',
    },
  },

  {
    // ── Known debt, downgraded so CI can block on everything else ──────────
    //
    // react-hooks 7 added React Compiler diagnostics. Because linting had been
    // broken, they arrived all at once: 61 errors across the existing codebase
    // on the first working run. They are real findings, not false positives:
    //
    //   set-state-in-effect (38)  setState called synchronously in an effect,
    //                             causing a second render pass immediately after
    //                             the first
    //   immutability (9)          reading or writing a value the compiler cannot
    //                             prove is stable
    //   purity (8)                Date.now(), Math.random() and similar called
    //                             during render, so two renders disagree
    //   static-components (6)     a component defined during render, which
    //                             remounts its whole subtree every time
    //
    // Leaving them as errors would mean either a red pipeline forever or
    // 61 behavioural changes bundled into a deployment change - both worse than
    // recording the debt here. Fix them per-component, then delete the entry.
    rules: {
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/immutability': 'warn',
      'react-hooks/purity': 'warn',
      'react-hooks/static-components': 'warn',
    },
  },

  {
    // Plain Node CommonJS utilities, run with `node scripts/x.js`, never bundled.
    // require() is correct here; import would not execute at all.
    files: ['scripts/**/*.js', 'db/**/*.js'],
    languageOptions: {
      sourceType: 'commonjs',
    },
    rules: {
      '@typescript-eslint/no-require-imports': 'off',
    },
  },
]
