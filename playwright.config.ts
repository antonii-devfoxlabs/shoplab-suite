import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
    testDir: './specs',
    timeout: 30_000,
    use: {
        // The shop under test: SHOP_URL when it is set, build 1.0 when not
        baseURL: process.env.SHOP_URL || 'https://shoplab-beige.vercel.app',
        locale: 'en-US',
    },
    projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
