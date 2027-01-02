// 실행하려면 비어 있는 MySQL 8 주소를 TEST_DATABASE_URL로 넘긴다. 테스트마다 데이터를 지운다.
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { after, before, beforeEach, test } from "node:test";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { count, max, sql } from "drizzle-orm";
import { createApp } from "../src/app.js";
import { Google } from "../src/auth/google.js";
import { Database } from "../src/database.js";
import {
  levelPosition,
  sessions,
  users,
  wordProgress,
  words as wordTable,
} from "../src/schema.js";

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
beforeEach(() => app.get(Database).orm.delete(users));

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
  words?: { level: string; id: number; memorized: boolean }[];
  positions?: { level: string; id: number; age: number }[];
}
interface Loaded {
  words: Record<string, number[]>;
  positions: { level: string; id: number }[];
}
const getUserId = async (cookie: string) => {
  const response = await call("/me", { headers: { cookie } });
  return ((await response.json()) as { userId: string | null }).userId;
};
const post = (cookie: string, body: unknown) =>
  call("/progress", {
    method: "POST",
    headers: { cookie, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
const base = { language: "japanese", words: [], positions: [] };
const save = async (cookie: string, changes: Changes) => {
  const response = await post(cookie, { ...base, ...changes });
  assert.equal(response.status, 204);
};
const load = async (cookie: string) => {
  const response = await call("/progress?language=japanese", { headers: { cookie } });
  assert.equal(response.status, 200);
  return (await response.json()) as Loaded;
};
const word = (id: number, memorized = true) => ({ level: "N5", id, memorized });
const position = (id: number, age = 0) => ({ level: "N5", id, age });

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
  await save(phone, { words: [word(1), word(2)] });
  await save(pc, { words: [word(3), { ...word(4), level: "N1" }] });
  for (const cookie of [phone, pc]) {
    assert.deepEqual((await load(cookie)).words, { N1: [4], N5: [1, 2, 3] });
  }
});

test("단어는 나중에 도착한 쪽을 따른다", async () => {
  const cookie = await login("kim");
  await save(cookie, { words: [word(1)] });
  await save(cookie, { words: [word(1, false)] });
  assert.deepEqual((await load(cookie)).words, {});
});

test("보던 위치는 늦게 도착해도 나중에 본 쪽을 따른다", async () => {
  const cookie = await login("kim");
  await save(cookie, { positions: [position(5, MINUTE)] });
  await save(cookie, { positions: [position(3, 10 * MINUTE)] });
  assert.equal((await load(cookie)).positions[0].id, 5);
  await save(cookie, { positions: [position(3)] });
  assert.equal((await load(cookie)).positions[0].id, 3);
});

test("시각을 한국 시간으로 저장하고, 행이 실제로 바뀔 때만 updated_at을 바꾼다", async () => {
  const cookie = await login("kim");
  const { orm } = app.get(Database);
  const times = async () =>
    (
      await orm
        .select({ created: wordProgress.createdAt, updated: wordProgress.updatedAt })
        .from(wordProgress)
    )[0];
  const isNow = (kst: string) =>
    Math.abs(Date.parse(`${kst.replace(" ", "T")}+09:00`) - Date.now()) < MINUTE;
  const wait = () => new Promise((resolve) => setTimeout(resolve, 20));

  await save(cookie, { words: [word(1)], positions: [position(1)] });
  const first = await times();
  assert.ok(isNow(first.created));
  const [{ changedAt }] = await orm.select().from(levelPosition);
  assert.ok(isNow(changedAt));

  await wait();
  await save(cookie, { words: [word(1)] });
  assert.deepEqual(await times(), first);
  await save(cookie, { words: [word(1, false)] });
  const last = await times();
  assert.equal(last.created, first.created);
  assert.ok(last.updated > first.updated);
});

test("기한이 지난 세션으로는 들어올 수 없다", async () => {
  const cookie = await login("kim");
  const { orm } = app.get(Database);
  await orm.update(sessions).set({ expiresAt: sql`NOW(3) + INTERVAL 1 MINUTE` });
  assert.ok(await getUserId(cookie));
  await orm.update(sessions).set({ expiresAt: sql`NOW(3) - INTERVAL 1 MINUTE` });
  assert.equal(await getUserId(cookie), null);
});

test("마지막으로 본 급수가 맨 뒤에 온다", async () => {
  const cookie = await login("kim");
  await save(cookie, {
    positions: [
      { level: "N3", id: 7, age: 0 },
      { level: "N5", id: 9, age: MINUTE },
    ],
  });
  assert.deepEqual((await load(cookie)).positions, [{ level: "N5", id: 9 }, { level: "N3", id: 7 }]);
});

test("동시에 보내도 빠지는 변경이 없다", async () => {
  const cookie = await login("kim");
  await Promise.all(
    Array.from({ length: 20 }, (_, i) => save(cookie, { words: [word(i + 1)] }))
  );
  assert.equal((await load(cookie)).words.N5.length, 20);
});

test("일본어 전체 진도를 한 번에 보낼 수 있다", async () => {
  const cookie = await login("kim");
  const words = Array.from({ length: 9221 }, (_, i) => word(i + 1));
  await save(cookie, { words });
  assert.equal((await load(cookie)).words.N5.length, 9221);
});

test("다른 회원의 진도는 보이지 않고, 탈퇴하면 내 것만 지워진다", async () => {
  const [kim, lee] = [await login("kim"), await login("lee")];
  await save(kim, { words: [word(1)] });
  await save(lee, { words: [word(2)] });
  assert.deepEqual((await load(lee)).words, { N5: [2] });

  assert.equal((await call("/me", { method: "DELETE", headers: { cookie: kim } })).status, 204);
  assert.equal((await post(kim, {})).status, 401);
  const rows = await app.get(Database).orm.select().from(wordProgress);
  assert.deepEqual(rows.map(({ wordId }) => wordId), [2]);
});

test("형식이 틀린 요청과 로그인하지 않은 요청은 거절한다", async () => {
  const cookie = await login("kim");
  for (const body of [
    {},
    { ...base, language: "klingon" },
    { ...base, language: "toString" },
    { ...base, words: [{ ...word(1), level: "N9" }] },
    { ...base, words: [word(0)] },
    { ...base, positions: [position(1, -1)] },
  ]) {
    assert.equal((await post(cookie, body)).status, 400);
  }
  const klingon = await call("/progress?language=klingon", { headers: { cookie } });
  assert.equal(klingon.status, 400);
  assert.equal((await post("session=none", base)).status, 401);
  assert.equal((await call("/progress?language=japanese")).status, 401);
});

test("급수마다 단어 수와 첫 단어를 준다", async () => {
  const levels = (await (await call("/words/japanese")).json()) as {
    level: string;
    total: number;
    firstWord: unknown;
  }[];
  assert.deepEqual(Object.fromEntries(levels.map(({ level, total }) => [level, total])), {
    N1: 3246,
    N2: 2648,
    N3: 1546,
    N4: 1037,
    N5: 744,
  });
  const n5 = levels.find(({ level }) => level === "N5");
  assert.deepEqual(n5?.firstWord, { original: "宛", pronunciation: "-ずつ" });
});

// 진도는 단어 번호로 저장된다. 빈 번호가 있으면 그 뒤의 진도가 모두 다른 단어로 밀린다
test("단어를 번호 순서대로 빈틈없이, 예문과 함께 준다", async () => {
  const words = (await (await call("/words/japanese/N5")).json()) as {
    koreans: string[];
    sentences: unknown[];
  }[];
  assert.equal(words.length, 744);
  assert.deepEqual(words[0].koreans, ["…씩", "같은 분량만큼 되풀이함"]);
  assert.deepEqual(words[0].sentences[1], {
    original:
      "<ruby><rb>宛</rb><rt>あてが</rt></ruby>い<ruby><rb>扶持</rb><rt>ぶち</rt></ruby>で<ruby><rb>暮</rb><rt>く</rt></ruby>らす",
    korean: "일방적으로 정해서 주는 급료로 생활하다",
  });

  const rows = await app
    .get(Database)
    .orm.select({ level: wordTable.level, total: count(), last: max(wordTable.id) })
    .from(wordTable)
    .groupBy(wordTable.language, wordTable.level);
  for (const { total, last } of rows) assert.equal(last, total);
});

test("없는 언어와 급수는 찾을 수 없다고 답한다", async () => {
  for (const path of ["klingon", "toString", "japanese/N9", "toString/0"]) {
    assert.equal((await call(`/words/${path}`)).status, 404);
  }
});
