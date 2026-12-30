const baseURL =
  process.env.SITE ||
  "http://127.0.0.1:4173" + (process.env.BASE_PATH || "/Cumbre-Study-Planner/");
export default {
  retries: process.env.CI ? 1 : 0,
  testDir: "tests",
  testMatch: "**/*.spec.mjs",
  use: {
    trace: "on-first-retry",
    baseURL,
  },
  webServer: process.env.SITE
    ? undefined
    : [
        {
          reuseExistingServer: false,
          command: "vite preview --host 127.0.0.1 --port 4174 --strictPort",
          url: baseURL.replace(":4173", ":4174"),
        },
        {
          reuseExistingServer: false,
          command:
            "vite build --mode test --outDir .tools/test-app && vite preview --outDir .tools/test-app --host 127.0.0.1 --port 4173 --strictPort",
          url: baseURL,
          timeout: 120000,
        },
      ],
};
