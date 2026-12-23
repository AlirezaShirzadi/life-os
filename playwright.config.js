export default {
  testMatch: "**/*.spec.js",
  webServer: {
    command: "npx vite preview --host 127.0.0.1",
    url: "http://127.0.0.1:4173/life-os/",
  },
  use: { launchOptions: { executablePath: process.env.CHROME_PATH } },
};
