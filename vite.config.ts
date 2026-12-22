import { defineConfig } from 'vite-plus'

export default defineConfig({
  pack: {
    entry: ['src/index.ts', 'src/client.ts'],
    format: 'esm',
    dts: true,
    clean: true,
    platform: 'node',
    fixedExtension: false,
  },
  test: {
    include: ['src/**/*.test.ts'],
  },
  fmt: {
    printWidth: 100,
    semi: false,
    singleQuote: true,
    ignorePatterns: ['dist/**'],
    sortImports: {
      groups: [
        'type-builtin',
        'builtin',
        'type-external',
        'external',
        ['type-subpath', 'type-internal'],
        ['subpath', 'internal'],
        'type-parent',
        'parent',
        'type-sibling',
        'sibling',
        'type-index',
        'index',
        'unknown',
      ],
    },
  },
  lint: {
    plugins: ['oxc', 'typescript', 'unicorn', 'import'],
    jsPlugins: [{ name: 'vite-plus', specifier: 'vite-plus/oxlint-plugin' }],
    ignorePatterns: ['dist/**'],
    options: {
      typeAware: true,
      typeCheck: true,
    },
    categories: {
      correctness: 'error',
    },
    rules: {
      'vite-plus/prefer-vite-plus-imports': 'error',
      'typescript/no-empty-object-type': 'error',
      'typescript/no-explicit-any': 'error',
      'typescript/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'separate-type-imports' },
      ],
      'typescript/consistent-type-exports': [
        'error',
        { fixMixedExportsWithInlineTypeSpecifier: false },
      ],
      'import/consistent-type-specifier-style': ['error', 'prefer-top-level'],
    },
  },
})
