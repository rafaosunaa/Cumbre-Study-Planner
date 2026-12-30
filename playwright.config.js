const baseURL =
  process.env.SITE ||
  "http://127.0.0.1:4173" + (process.env.BASE_PATH || "/study-planner/");
export default {
  retries: process.env.CI ? 1 : 0,
  testDir: "tests",
  testMatch: "**/*.spec.mjs",
  use: {
    trace: "on-first-retry",
    baseURL,
    storageState: {
      cookies: [],
      origins: [
        {
          origin: new URL(baseURL).origin,
          localStorage: [{ name: "cumbre:guest", value: "yes" }],
        },
      ],
    },
  },
  webServer: process.env.SITE
    ? undefined
    : {
        reuseExistingServer: false,
        command: "npm run preview",
        url:
          "http://127.0.0.1:4173" +
          (process.env.BASE_PATH || "/study-planner/"),
      },
};
