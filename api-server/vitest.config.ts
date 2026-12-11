import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.spec.ts'],
    env: {
      NODE_ENV: 'test',
      API_MONGODB_URI: 'mongodb://localhost:27017/netflix_api_test',
      API_REDIS_URL: 'redis://localhost:6379',
    },
  },
});
