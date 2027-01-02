// 브라우저 테스트가 쓰는 서버. Google 로그인 화면만 계정을 직접 적는 화면으로 바꾼다.
import type { NextFunction, Request, Response } from "express";
import { Google } from "../src/auth/google.js";
import { createTestApp } from "./testApp.js";

const PORT = 4000;
const API_URL = `http://localhost:${PORT}`;

const app = await createTestApp({
  PORT,
  API_URL,
  WEB_ORIGINS: ["http://localhost:5180"],
});
app.get(Google).loginUrl = (state) => `${API_URL}/fake-google/${state}`;
// 테스트가 늘어도 로그인 횟수 제한에 걸리지 않게 요청마다 다른 IP에서 온 것으로 본다
let ip = 0;
app.use((request: Request, _: Response, next: NextFunction) => {
  ip++;
  request.headers["x-forwarded-for"] = `10.${(ip >> 16) & 255}.${(ip >> 8) & 255}.${ip & 255}`;
  next();
});
app.use("/fake-google/:state", (request: Request<{ state: string }>, response: Response) => {
  response.send(`<!doctype html>
<form action="/auth/google/callback">
  <input type="hidden" name="state" value="${encodeURIComponent(request.params.state)}">
  <label>계정 <input name="code"></label>
  <button>계속</button>
</form>`);
});
await app.listen(PORT);
