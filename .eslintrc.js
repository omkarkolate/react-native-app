// Import boundaries, enforced instead of left to convention.
//
// Layers, lowest first:  config -> services -> api -> features -> navigation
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
      files: ['src/api/**'],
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
