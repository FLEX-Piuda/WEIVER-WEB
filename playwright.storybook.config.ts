import { defineConfig } from '@playwright/test';

import base from './playwright.config';

const port = process.env.STORYBOOK_E2E_PORT ?? '6235';
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  ...base,
  testMatch: '**/*.storybook.spec.ts',
  testIgnore: [],
  use: { ...base.use, baseURL },
  webServer: {
    command: `pnpm exec storybook dev --host 127.0.0.1 --port ${port} --ci --no-open --disable-telemetry`,
    url: `${baseURL}/index.json`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
