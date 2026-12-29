const baseURL = process.env.SITE || "http://127.0.0.1:4173/study-planner/";
export default {
  testDir: "tests",
  testMatch: "**/*.spec.mjs",
  use: {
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
        command: "npm run preview",
        url: "http://127.0.0.1:4173/study-planner/",
      },
};
