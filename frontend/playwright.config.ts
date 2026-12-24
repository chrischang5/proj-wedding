import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  use: {
    baseURL: "http://localhost:3100",
    reducedMotion: "reduce",
  },
  webServer: [
    {
      command:
        "uv run manage.py testserver e2e --addrport 127.0.0.1:8100 --noinput",
      cwd: "../backend",
      url: "http://127.0.0.1:8100/health",
      env: { DB_NAME: "proj_wedding_e2e", DJANGO_DEBUG: "true" },
    },
    {
      command: "npm run build && npm run start -- --port 3100",
      url: "http://localhost:3100/invite",
      env: { API_URL: "http://127.0.0.1:8100" },
      timeout: 180_000,
    },
  ],
});
