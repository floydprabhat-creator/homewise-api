import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
    // Fixed values so tests behave the same on every machine, whatever is in .env (dotenv never overrides these).
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: 'postgres://test:test@localhost:5432/homewise_test',
      JWT_SECRET: 'test-secret-test-secret-test-secret-1234',
      CRON_SECRET: 'test-cron-secret-1234',
      EMAIL_DRIVER: 'log',
      LOG_LEVEL: 'silent',
    },
  },
});
