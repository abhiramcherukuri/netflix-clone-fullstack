import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.spec.ts'],
    env: {
      NODE_ENV: 'test',
      AUTH_MONGODB_URI: 'mongodb://localhost:27017/netflix_auth_test',
      AUTH_REDIS_URL: 'redis://localhost:6379',
      AUTH_COOKIE_SECRET: 'test-cookie-secret-at-least-32-characters-long',
    },
  },
});
