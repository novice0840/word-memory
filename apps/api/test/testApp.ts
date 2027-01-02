import { createApp } from "../src/app.js";
import { Google } from "../src/auth/google.js";
import type { Env } from "../src/config.js";

/** 실제 서버와 같은 코드로, 테스트용 데이터베이스와 가짜 Google을 쓰는 앱을 만든다 */
export const createTestApp = async (config: Pick<Env, "PORT" | "API_URL" | "WEB_ORIGINS">) => {
  const url = process.env.TEST_DATABASE_URL;
  // 운영 데이터베이스를 넣어 회원을 지우는 일이 없게 이름을 확인한다
  if (!url || !new URL(url).pathname.includes("test")) {
    throw new Error("TEST_DATABASE_URL에 이름이 test가 들어간 데이터베이스를 지정하세요");
  }
  const app = await createApp({
    ...config,
    DATABASE_URL: url,
    GOOGLE_CLIENT_ID: "client",
    GOOGLE_CLIENT_SECRET: "secret",
  });
  // Google 대신 코드를 그대로 계정 번호로 쓴다
  app.get(Google).getSub = async (code) => {
    if (code === "bad") throw new Error("거절");
    return code;
  };
  return app;
};
