import { defineConfig, devices } from "@playwright/test";

const API_URL = "http://localhost:4000";
const WEB_URL = "http://localhost:5180";

// 실행하려면 비어 있는 MySQL 주소를 TEST_DATABASE_URL로 넘긴다.
export default defineConfig({
  testDir: "e2e",
  // 테스트마다 계정이 달라서 함께 돌려도 섞이지 않는다
  fullyParallel: true,
  timeout: 60_000,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: WEB_URL,
    // 실패하면 그때의 화면과 요청을 되짚어 볼 수 있게 남긴다
    trace: "retain-on-failure",
  },
  // 적은 순서대로 켠다. 앱은 빌드할 때 API에서 단어를 받으므로 API가 먼저 떠야 한다.
  // 이미 떠 있는 서버는 운영 API를 보고 있을 수 있어서 다시 쓰지 않는다
  webServer: [
    {
      command: "npm run test:server --workspace=api",
      cwd: "../..",
      url: `${API_URL}/health`,
      timeout: 120_000,
      stdout: "pipe",
    },
    {
      command: "npm run build && npm start",
      env: { NEXT_PUBLIC_API_URL: API_URL },
      url: WEB_URL,
      timeout: 300_000,
    },
  ],
});
