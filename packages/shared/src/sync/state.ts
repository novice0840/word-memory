import { LAST_WORD_KEY } from "../constants";
import { parseJson, setLocalStorage } from "../hooks/useLocalStorage";
import type { LevelSummary } from "../types";
import { normalizeProgress, type Progress } from "../utils/progress";

// 화면은 늘 localStorage의 진도만 읽고 쓴다. 여기에는 서버에 아직 보내지 못한 변경만 따로 모은다.
const SYNC_KEY = "sync";

interface SyncState {
  userId: string;
  /** "N5:12" → 바뀐 값과 이 기기의 시각 */
  words: Record<string, { memorized: boolean; at: number }>;
  /** 급수 → 보던 단어와 이 기기의 시각 */
  positions: Record<string, { id: number; at: number }>;
}

/** 서버에 저장된 진도 전체 */
export interface ServerProgress {
  /** 급수 → 외운 단어 */
  words: Record<string, number[]>;
  /** 오래된 것부터 온다 */
  positions: { level: string; id: number }[];
}

export const readSyncState = () =>
  parseJson(localStorage.getItem(SYNC_KEY)) as SyncState | null;

const writeSyncState = (state: SyncState) => setLocalStorage(SYNC_KEY, state);

export const readProgress = ({ id, total }: LevelSummary) =>
  normalizeProgress(parseJson(localStorage.getItem(id)), total);

/** 진도를 저장하고, 로그인한 적이 있는 기기면 바뀐 단어를 보낼 목록에 넣는다 */
export const saveProgress = (level: LevelSummary, next: Progress) => {
  const prev = readProgress(level);
  setLocalStorage(level.id, next);

  const state = readSyncState();
  if (!state) return;
  const at = Date.now();
  const before = new Set(prev.memoryList);
  const after = new Set(next.memoryList);
  for (const id of next.memoryList) {
    if (!before.has(id)) state.words[`${level.id}:${id}`] = { memorized: true, at };
  }
  // 초기화한 단어도 지우지 않고 보낸다. 그래야 다른 기기의 옛 진도가 되살아나지 않는다
  for (const id of prev.memoryList) {
    if (!after.has(id)) state.words[`${level.id}:${id}`] = { memorized: false, at };
  }
  if (prev.curIndex !== next.curIndex) {
    state.positions[level.id] = { id: next.curIndex, at };
  }
  writeSyncState(state);
};

/** 로그인한 회원과 이 기기의 진도를 잇는다 */
export const linkUser = (userId: string, levels: LevelSummary[]) => {
  const prev = readSyncState();
  if (prev?.userId === userId) return;

  const state: SyncState = { userId, words: {}, positions: {} };
  if (prev) {
    // 다른 회원이 쓰던 기기다. 그 회원의 진도가 섞이지 않게 비우고 서버에서 받는다
    levels.forEach(({ id }) => localStorage.removeItem(id));
    localStorage.removeItem(LAST_WORD_KEY);
  } else {
    // 첫 로그인이면 기기에 있던 진도를 모두 올려 서버의 진도와 합친다
    const at = Date.now();
    for (const level of levels) {
      const { memoryList, curIndex } = readProgress(level);
      for (const id of memoryList) {
        state.words[`${level.id}:${id}`] = { memorized: true, at };
      }
      // 언제 본 위치인지 모르므로, 서버에 위치가 있으면 그쪽을 따른다
      if (curIndex !== 1) state.positions[level.id] = { id: curIndex, at: 0 };
    }
  }
  writeSyncState(state);
};

export const unlinkUser = () => {
  localStorage.removeItem(SYNC_KEY);
};

export const hasChanges = ({ words, positions }: SyncState) =>
  Object.keys(words).length + Object.keys(positions).length > 0;

export const createRequest = ({ words, positions }: SyncState) => {
  const now = Date.now();
  // 시계가 뒤로 맞춰졌으면 음수가 될 수 있다
  const age = (at: number) => Math.max(0, now - at);
  return {
    words: Object.entries(words).map(([key, { memorized, at }]) => {
      const [level, id] = key.split(":");
      return { level, id: Number(id), memorized, age: age(at) };
    }),
    positions: Object.entries(positions).map(([level, { id, at }]) => ({
      level,
      id,
      age: age(at),
    })),
  };
};

/** 저장된 변경을 보낼 목록에서 뺀다. sent는 요청을 만들 때의 상태다 */
export const clearSent = (sent: SyncState) => {
  const state = readSyncState();
  // 응답을 기다리는 동안 다른 탭에서 계정이 바뀌었다
  if (state?.userId !== sent.userId) return;

  // 기다리는 동안 다시 바꾼 것은 남겨 두고 다음에 보낸다
  for (const [key, { at }] of Object.entries(sent.words)) {
    if (state.words[key]?.at === at) delete state.words[key];
  }
  for (const [level, { at }] of Object.entries(sent.positions)) {
    if (state.positions[level]?.at === at) delete state.positions[level];
  }
  writeSyncState(state);
};

/**
 * 이 기기의 진도를 서버의 진도로 바꾼다. 아직 보내지 못한 변경은 그대로 둔다.
 * 마지막으로 본 급수가 다른 기기에서 바뀌었으면 그 급수를 돌려준다.
 */
export const applyServerProgress = (
  userId: string,
  { words, positions }: ServerProgress,
  levels: LevelSummary[]
): LevelSummary | null => {
  const state = readSyncState();
  // 응답을 기다리는 동안 다른 탭에서 계정이 바뀌었다
  if (state?.userId !== userId) return null;

  let lastLevel: LevelSummary | null = null;
  for (const level of levels) {
    const progress = readProgress(level);
    const saved = new Set(words[level.id]);
    const isMemorized = (id: number) =>
      state.words[`${level.id}:${id}`]?.memorized ?? saved.has(id);
    // 이 기기에만 있는 단어는 아직 보내지 못한 것만 남는다
    const memoryList = [...new Set([...progress.memoryList, ...saved])].filter(isMemorized);

    const position = positions.find((p) => p.level === level.id);
    const curIndex =
      position && !state.positions[level.id] ? position.id : progress.curIndex;

    const next = normalizeProgress({ memoryList, curIndex }, level.total);
    if (JSON.stringify(next) !== JSON.stringify(progress)) setLocalStorage(level.id, next);
    if (next.curIndex !== progress.curIndex && positions.at(-1) === position) {
      lastLevel = level;
    }
  }
  return lastLevel;
};
