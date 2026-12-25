// Import boundaries, enforced instead of left to convention.
//
// Layers, lowest first:  config -> services -> api -> query -> features -> navigation
//                        ui (depends on none of the others)
// A layer may import from layers to its left, never to its right.

const deepFeatureImport = {
  group: ['@features/*/*'],
  message:
    "Import a feature through its public API ('@features/<name>'), not its internal files.",
};

const sharedImportingApp = {
  group: [
    '@features',
    '@features/*',
    '@navigation',
    '@navigation/*',
    '**/features/**',
    '**/navigation/**',
  ],
  message: 'Shared layers must not depend on features or navigation.',
};

const belowApiImportingApi = {
  group: ['@api', '@api/*', '**/api/**'],
  message: 'This layer sits below the API layer and must not depend on it.',
};

// A shared layer is used through its alias ('@api'), which resolves to its
// public index. A relative path or a deeper alias path reaches its internals.
const sharedLayerInternals = {
  group: [
    '**/api/**',
    '**/config/**',
    '**/query/**',
    '**/services/**',
    '**/ui/**',
    '@api/*',
    '@config/*',
    '@query/*',
    '@services/*',
    '@ui/*',
  ],
  message:
    "Import a shared layer through its public API ('@api', '@ui', ...), not its internal files.",
};

const restrict = (...patterns) => ({
  'no-restricted-imports': ['error', { patterns }],
});

module.exports = {
  root: true,
  extends: '@react-native',
  ignorePatterns: ['coverage/'],
  rules: restrict(deepFeatureImport),
  overrides: [
    {
      files: ['src/features/**', 'src/navigation/**', 'App.tsx'],
      rules: restrict(deepFeatureImport, sharedLayerInternals),
    },
    {
      files: ['src/api/**', 'src/query/**'],
      rules: restrict(deepFeatureImport, sharedImportingApp),
    },
    {
      files: ['src/config/**', 'src/services/**', 'src/ui/**'],
      rules: restrict(
        deepFeatureImport,
        sharedImportingApp,
        belowApiImportingApi,
      ),
    },
  ],
};
