import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // Les fichiers partagent une base réservée aux tests, vidée avant chacun d'eux.
    fileParallelism: false,
    env: {
      MONGODB_URI:
        process.env.MONGODB_URI_TEST ??
        'mongodb://127.0.0.1:27017/quizcore_test',
      JWT_SECRET: 'secret-reserve-aux-tests-de-bout-en-bout',
    },
  },
});
