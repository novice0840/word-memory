// 실행하려면 비어 있는 MySQL 8 주소를 TEST_DATABASE_URL로 넘긴다. 테스트마다 데이터를 지운다.
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { after, before, beforeEach, test } from "node:test";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { createApp } from "../src/app.js";
import { Google } from "../src/auth/google.js";
import { Database } from "../src/database.js";

const WEB = "http://localhost:5180";
const MINUTE = 60_000;
let app: NestExpressApplication;
let api: string;

before(async () => {
  const url = process.env.TEST_DATABASE_URL;
  if (!url || !new URL(url).pathname.includes("test")) {
    throw new Error("TEST_DATABASE_URL에 이름이 test가 들어간 데이터베이스를 지정하세요");
  }
  app = await createApp({
    PORT: 0,
    DATABASE_URL: url,
    API_URL: "https://api.test",
    WEB_ORIGINS: [WEB, "https://japanese.test"],
    GOOGLE_CLIENT_ID: "client",
    GOOGLE_CLIENT_SECRET: "secret",
  });
  // Google 대신 코드를 그대로 계정 번호로 쓴다
  app.get(Google).getSub = async (code) => {
    if (code === "bad") throw new Error("거절");
    return code;
  };
  await app.listen(0);
  api = `http://127.0.0.1:${(app.getHttpServer().address() as AddressInfo).port}`;
});
after(() => app.close());
beforeEach(() => app.get(Database).pool.query("DELETE FROM users"));

// 로그인 횟수 제한에 걸리지 않도록 요청마다 다른 IP에서 온 것처럼 보낸다
let ip = 0;
const call = (path: string, init: RequestInit = {}) =>
  fetch(api + path, {
    redirect: "manual",
    ...init,
    headers: { origin: WEB, "x-forwarded-for": `10.0.${ip >> 8}.${ip++ & 255}`, ...init.headers },
  });

const cookieOf = (response: Response, name: string) =>
  response.headers.getSetCookie().find((cookie) => cookie.startsWith(`${name}=`))!;

const startLogin = async (origin = WEB) => {
  const response = await call(`/auth/google?origin=${encodeURIComponent(origin)}`);
  const state = new URL(response.headers.get("location")!).searchParams.get("state")!;
  return { state, cookie: cookieOf(response, "login").split(";")[0] };
};

const login = async (account: string) => {
  const { state, cookie } = await startLogin();
  const response = await call(`/auth/google/callback?code=${account}&state=${state}`, {
    headers: { cookie },
  });
  return cookieOf(response, "session").split(";")[0];
};

interface Changes {
  since?: number;
  words?: { level: string; id: number; memorized: boolean; age: number }[];
  positions?: { level: string; id: number; age: number }[];
}
interface Synced {
  version: number;
  words: { level: string; id: number; memorized: boolean }[];
  positions: { level: string; id: number }[];
}
const getUserId = async (cookie: string) => {
  const response = await call("/me", { headers: { cookie } });
  return ((await response.json()) as { userId: string | null }).userId;
};
const post = (cookie: string, body: unknown) =>
  call("/progress/sync", {
    method: "POST",
    headers: { cookie, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
const sync = async (cookie: string, changes: Changes = {}) => {
  const response = await post(cookie, {
    language: "japanese",
    since: 0,
    words: [],
    positions: [],
    ...changes,
  });
  assert.equal(response.status, 200);
  return (await response.json()) as Synced;
};
const word = (id: number, memorized = true, age = 0) => ({ level: "N5", id, memorized, age });

test("로그인하면 시작한 앱으로 돌아오고, 로그아웃하면 세션이 바로 끊긴다", async () => {
  const { state, cookie } = await startLogin("https://japanese.test");
  const response = await call(`/auth/google/callback?code=kim&state=${state}`, {
    headers: { cookie },
  });
  assert.equal(response.headers.get("location"), "https://japanese.test");
  const session = cookieOf(response, "session");
  assert.match(session, /HttpOnly; Secure; SameSite=Lax/);

  const token = session.split(";")[0];
  assert.ok(await getUserId(token));
  await call("/auth/logout", { method: "POST", headers: { cookie: token } });
  assert.equal(await getUserId(token), null);
});

test("모르는 주소로는 돌려보내지 않는다", async () => {
  const { state, cookie } = await startLogin("https://evil.test");
  const response = await call(`/auth/google/callback?code=kim&state=${state}`, {
    headers: { cookie },
  });
  assert.equal(response.headers.get("location"), WEB);
});

test("state가 다르거나 Google이 거절하면 로그인되지 않는다", async () => {
  const { state, cookie } = await startLogin();
  for (const [query, headers] of [
    ["code=kim&state=other", { cookie }],
    [`code=kim&state=${state}`, {}],
    ["code=kim", {}],
    [`code=bad&state=${state}`, { cookie }],
  ] as [string, Record<string, string>][]) {
    const response = await call(`/auth/google/callback?${query}`, { headers });
    assert.equal(response.headers.get("location"), `${WEB}/?login=failed`);
    assert.equal(cookieOf(response, "session"), undefined);
  }
});

test("다른 사이트에서 보낸 변경 요청은 쿠키가 있어도 거절한다", async () => {
  const cookie = await login("kim");
  for (const origin of ["https://evil.test", "null"]) {
    const response = await call("/me", { method: "DELETE", headers: { cookie, origin } });
    assert.equal(response.status, 403);
  }
});

test("두 기기에서 따로 외운 단어가 모두 남는다", async () => {
  const [phone, pc] = [await login("kim"), await login("kim")];
  const first = await sync(phone, { words: [word(1), word(2)] });
  const second = await sync(pc, { words: [word(3)] });
  assert.deepEqual(second.words.map(({ id }) => id), [1, 2, 3]);
  // 휴대폰은 모르는 것만 받는다
  const third = await sync(phone, { since: first.version });
  assert.deepEqual(third.words, [{ level: "N5", id: 3, memorized: true }]);
});

test("늦게 도착해도 나중에 바꾼 쪽을 따른다", async () => {
  const cookie = await login("kim");
  await sync(cookie, { words: [word(1, false, MINUTE)] });
  const late = await sync(cookie, { words: [word(1, true, 10 * MINUTE)] });
  assert.deepEqual(late.words, [{ level: "N5", id: 1, memorized: false }]);
  const newer = await sync(cookie, { words: [word(1, true)] });
  assert.equal(newer.words[0].memorized, true);
});

test("마지막으로 본 급수가 맨 뒤에 온다", async () => {
  const cookie = await login("kim");
  const { positions } = await sync(cookie, {
    positions: [
      { level: "N3", id: 7, age: 0 },
      { level: "N5", id: 9, age: MINUTE },
    ],
  });
  assert.deepEqual(positions, [{ level: "N5", id: 9 }, { level: "N3", id: 7 }]);
});

test("동시에 보내도 버전이 겹치지 않아 빠지는 변경이 없다", async () => {
  const cookie = await login("kim");
  const results = await Promise.all(
    Array.from({ length: 20 }, (_, i) => sync(cookie, { words: [word(i + 1)] }))
  );
  assert.equal(new Set(results.map(({ version }) => version)).size, 20);
  assert.equal((await sync(cookie)).words.length, 20);
});

test("일본어 전체 진도를 한 번에 보낼 수 있다", async () => {
  const cookie = await login("kim");
  const words = Array.from({ length: 9221 }, (_, i) => word(i + 1, true, 1_700_000_000_000));
  assert.equal((await sync(cookie, { words })).words.length, 9221);
});

test("다른 회원의 진도는 보이지 않고, 탈퇴하면 내 것만 지워진다", async () => {
  const [kim, lee] = [await login("kim"), await login("lee")];
  await sync(kim, { words: [word(1)] });
  assert.deepEqual((await sync(lee, { words: [word(2)] })).words.map(({ id }) => id), [2]);

  assert.equal((await call("/me", { method: "DELETE", headers: { cookie: kim } })).status, 204);
  assert.equal((await post(kim, {})).status, 401);
  const [rows] = await app.get(Database).pool.query("SELECT word_id FROM word_progress");
  assert.deepEqual(rows, [{ word_id: 2 }]);
});

test("형식이 틀린 요청과 로그인하지 않은 요청은 거절한다", async () => {
  const cookie = await login("kim");
  const base = { language: "japanese", since: 0, words: [], positions: [] };
  for (const body of [
    {},
    { ...base, language: "klingon" },
    { ...base, language: "toString" },
    { ...base, words: [{ ...word(1), level: "N9" }] },
    { ...base, words: [word(0)] },
    { ...base, words: [word(1, true, -1)] },
  ]) {
    assert.equal((await post(cookie, body)).status, 400);
  }
  assert.equal((await post("session=none", base)).status, 401);
});
