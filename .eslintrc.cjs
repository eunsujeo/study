module.exports = {
  root: true,
  env: { node: true, browser: true, es2024: true },
  parserOptions: { ecmaVersion: 'latest', sourceType: 'module' },
  ignorePatterns: ['node_modules/', 'dist/', '.astro/', 'tools/.compiled/'],
};
