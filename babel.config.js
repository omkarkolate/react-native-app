module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [
    '@babel/plugin-transform-export-namespace-from',
    [
      'module-resolver',
      {
        root: ['./src'],
        extensions: ['.ios.js', '.android.js', '.js', '.ts', '.tsx', '.json'],
        alias: {
          '@features': './src/features',
          '@navigation': './src/navigation',
          '@services': './src/services',
          '@api': './src/api',
          '@config': './src/config',
          '@query': './src/query',
          '@ui': './src/ui',
        },
      },
    ],
  ],
};
