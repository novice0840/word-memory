import { parseJson } from "../hooks/useLocalStorage";
import type { LevelSummary } from "../types";
import { normalizeProgress, type Progress } from "../utils/progress";
import { readProgress, saveProgress } from "./state";

const HASH = "#import=";

/** 진도를 담은 새 주소. # 뒤의 값은 서버로 전송되지 않는다 */
export const createMoveUrl = (to: string, levels: LevelSummary[]) => {
  const entries = levels.map((level) => [level.id, readProgress(level)]);
  return `${to}/${HASH}${btoa(JSON.stringify(Object.fromEntries(entries)))}`;
};

/** 주소에 담겨 온 진도를 읽는다. 누구나 주소를 만들 수 있으므로 값을 걸러서 쓴다 */
export const readMovedProgress = (hash: string, levels: LevelSummary[]) => {
  if (!hash.startsWith(HASH)) return null;
  let text: string;
  try {
    text = atob(hash.slice(HASH.length));
  } catch {
    return null;
  }
  const data = parseJson(text) as Record<string, unknown> | null;
  if (!data) return null;
  const moved = levels.map((level) => ({
    level,
    progress: normalizeProgress(data[level.id], level.total),
  }));
  return moved.some(({ progress }) => progress.memoryList.length || progress.curIndex !== 1)
    ? moved
    : null;
};

/** 이 기기의 진도에 더한다. 이미 외운 단어나 보던 위치는 바꾸지 않는다 */
export const importProgress = (
  moved: { level: LevelSummary; progress: Progress }[]
) => {
  for (const { level, progress } of moved) {
    const current = readProgress(level);
    saveProgress(level, {
      memoryList: [...new Set([...current.memoryList, ...progress.memoryList])],
      curIndex: current.curIndex === 1 ? progress.curIndex : current.curIndex,
    });
  }
};
