import {
  createMoveUrl,
  importProgress,
  readMovedProgress,
  readProgress,
  saveProgress,
} from "../sync";
import {
  applyServerProgress,
  clearSent,
  createRequest,
  linkUser,
  readSyncState,
  type ServerProgress,
} from "../sync/state";
import type { LevelSummary } from "../types";

const level = (id: string): LevelSummary => ({ id, tone: "green", total: 10, firstWord: "" });
const N5 = level("N5");
const N4 = level("N4");
const levels = [N5, N4];

const load = (progress: Partial<ServerProgress>, userId = "kim") =>
  applyServerProgress(userId, { words: {}, positions: [], ...progress }, levels);
const request = () => createRequest(readSyncState()!);

beforeEach(() => localStorage.clear());

it("로그인한 적이 없으면 보낼 것을 모으지 않는다", () => {
  saveProgress(N5, { memoryList: [1], curIndex: 2 });
  expect(readSyncState()).toBeNull();
});

it("첫 로그인에는 기기에 있던 진도를 모두 보내고, 위치는 서버 것을 앞세운다", () => {
  saveProgress(N5, { memoryList: [1, 2], curIndex: 3 });
  linkUser("kim", levels);
  const { words, positions } = request();
  expect(words.map(({ id, memorized }) => [id, memorized])).toEqual([[1, true], [2, true]]);
  expect(positions[0].age).toBeGreaterThan(1e12);

  clearSent(readSyncState()!);
  load({ words: { N5: [1, 2, 7] }, positions: [{ level: "N5", id: 8 }] });
  expect(readProgress(N5)).toEqual({ memoryList: [1, 2, 7], curIndex: 8 });
  expect(request()).toEqual({ words: [], positions: [] });
});

it("바뀐 단어만 보내고, 초기화도 단어마다 보낸다", () => {
  linkUser("kim", levels);
  saveProgress(N5, { memoryList: [1, 2], curIndex: 3 });
  clearSent(readSyncState()!);
  saveProgress(N5, { memoryList: [], curIndex: 1 });
  expect(request().words).toMatchObject([
    { level: "N5", id: 1, memorized: false },
    { level: "N5", id: 2, memorized: false },
  ]);
});

it("응답을 기다리는 동안 바꾼 것은 덮어쓰지 않고 다음에 보낸다", () => {
  vi.useFakeTimers();
  linkUser("kim", levels);
  saveProgress(N5, { memoryList: [1], curIndex: 2 });
  const sent = readSyncState()!;
  vi.advanceTimersByTime(100);
  saveProgress(N5, { memoryList: [], curIndex: 1 });
  clearSent(sent);
  load({ words: { N5: [1] }, positions: [{ level: "N5", id: 2 }] });
  vi.useRealTimers();
  expect(readProgress(N5)).toEqual({ memoryList: [], curIndex: 1 });
  expect(request().words).toMatchObject([{ id: 1, memorized: false }]);
});

it("다른 기기에서 초기화한 단어는 지우고, 아직 보내지 못한 단어는 남긴다", () => {
  linkUser("kim", levels);
  saveProgress(N5, { memoryList: [1, 2], curIndex: 3 });
  clearSent(readSyncState()!);
  saveProgress(N5, { memoryList: [1, 2, 3], curIndex: 4 });
  load({ words: { N5: [2, 9] }, positions: [{ level: "N5", id: 3 }] });
  expect(readProgress(N5)).toEqual({ memoryList: [2, 3, 9], curIndex: 4 });
  expect(request().words).toMatchObject([{ id: 3, memorized: true }]);
});

it("다른 기기에서 마지막으로 본 급수를 알려 준다", () => {
  linkUser("kim", levels);
  const positions = [{ level: "N5", id: 2 }, { level: "N4", id: 5 }];
  expect(load({ positions })).toBe(N4);
  expect(load({ positions })).toBeNull();
});

it("다른 회원이 로그인하면 앞 회원의 진도를 섞지 않는다", () => {
  linkUser("kim", levels);
  saveProgress(N5, { memoryList: [1], curIndex: 2 });
  const sent = readSyncState()!;
  linkUser("lee", levels);
  expect(readProgress(N5)).toEqual({ memoryList: [], curIndex: 1 });
  expect(request()).toEqual({ words: [], positions: [] });
  // 앞 회원에게 가던 응답이 늦게 도착해도 무시한다
  saveProgress(N5, { memoryList: [3], curIndex: 1 });
  clearSent(sent);
  load({ words: { N5: [1] } }, "kim");
  expect(readProgress(N5).memoryList).toEqual([3]);
  expect(request().words).toMatchObject([{ id: 3, memorized: true }]);
});

it("예전 주소의 진도를 새 주소의 진도에 더한다", () => {
  saveProgress(N5, { memoryList: [1, 2], curIndex: 3 });
  saveProgress(N4, { memoryList: [4], curIndex: 5 });
  const { hash } = new URL(createMoveUrl("https://new.test", levels));

  localStorage.clear();
  saveProgress(N5, { memoryList: [2, 9], curIndex: 10 });
  importProgress(readMovedProgress(hash, levels)!);
  expect(readProgress(N5)).toEqual({ memoryList: [2, 9, 1], curIndex: 10 });
  expect(readProgress(N4)).toEqual({ memoryList: [4], curIndex: 5 });
});

it("망가진 이전 주소는 무시한다", () => {
  for (const hash of ["", "#import=%%", `#import=${btoa("[1]")}`, `#import=${btoa('{"N5":{"memoryList":[99]}}')}`]) {
    expect(readMovedProgress(hash, levels)).toBeNull();
  }
});
