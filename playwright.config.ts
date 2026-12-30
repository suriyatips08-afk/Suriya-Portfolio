import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:4189/Suriya-Portfolio/'
export default defineConfig({
  testDir: 'tests',
  timeout: 30000,
  use: { baseURL, trace: 'retain-on-failure' },
  webServer: {
    command:
      'npm run preview -- --host 127.0.0.1 --port 4189 --strictPort --base /Suriya-Portfolio/ --outDir pages',
    url: baseURL,
    reuseExistingServer: false,
  },
  projects: (['chromium', 'firefox'] as const).flatMap((browserName) =>
    [1440, 375].map((width) => ({
      name: browserName + '-' + width,
      use: {
        browserName,
        viewport: { width, height: width === 375 ? 812 : 900 },
        reducedMotion: width === 375 ? ('reduce' as const) : ('no-preference' as const),
      },
    })),
  ),
})
