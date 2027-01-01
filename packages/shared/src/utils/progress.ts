// 진도는 급수마다 localStorage에 { memoryList, curIndex }로 저장한다.
// 두 값 모두 배열 순번이 아니라 1부터 세는 단어 번호다.
export interface Progress {
  memoryList: number[];
  curIndex: number;
}

export const getNextIndex = (curIndex: number, total: number) =>
  curIndex >= total ? 1 : curIndex + 1;

export const getPrevIndex = (curIndex: number, total: number) =>
  curIndex <= 1 ? total : curIndex - 1;

/** 다음에 볼 외우지 않은 단어. 모두 외웠으면 null */
export const getNextUnmemorizedIndex = (
  curIndex: number,
  memoryList: number[],
  total: number
) => {
  const memorized = new Set(memoryList);
  let index = curIndex;
  for (let i = 0; i < total; i++) {
    index = getNextIndex(index, total);
    if (!memorized.has(index)) return index;
  }
  return null;
};

/**
 * 저장된 값을 쓸 수 있는 범위로 맞춘다.
 * 예전 버전은 curIndex에 0이나 null을 저장해 그 급수에 다시 들어갈 수 없게 만들었다.
 */
export const normalizeProgress = (stored: unknown, total: number): Progress => {
  const { memoryList, curIndex } = (stored ?? {}) as Partial<Progress>;
  const isWordNumber = (n: unknown): n is number =>
    Number.isInteger(n) && (n as number) >= 1 && (n as number) <= total;

  return {
    memoryList: Array.isArray(memoryList)
      ? [...new Set(memoryList.filter(isWordNumber))]
      : [],
    curIndex: isWordNumber(curIndex) ? curIndex : 1,
  };
};

export const memorize = (progress: Progress, total: number): Progress => {
  const { memoryList, curIndex } = progress;
  const next = memoryList.includes(curIndex)
    ? memoryList
    : [...memoryList, curIndex];
  return {
    memoryList: next,
    curIndex: getNextUnmemorizedIndex(curIndex, next, total) ?? curIndex,
  };
};
