import {
  getNextIndex,
  getNextUnmemorizedIndex,
  getPrevIndex,
  memorize,
  normalizeProgress,
} from "../utils/progress";

describe("단어 번호 이동", () => {
  it("1부터 마지막 번호까지 돌고 0이 되지 않는다", () => {
    expect(getNextIndex(1, 3)).toBe(2);
    expect(getNextIndex(2, 3)).toBe(3);
    expect(getNextIndex(3, 3)).toBe(1);
    expect(getPrevIndex(1, 3)).toBe(3);
    expect(getPrevIndex(3, 3)).toBe(2);
  });

  it("외운 단어를 건너뛰고, 모두 외웠으면 null이다", () => {
    expect(getNextUnmemorizedIndex(1, [2, 3], 4)).toBe(4);
    expect(getNextUnmemorizedIndex(4, [1], 4)).toBe(2);
    expect(getNextUnmemorizedIndex(2, [1, 3], 3)).toBe(2);
    expect(getNextUnmemorizedIndex(1, [1, 2, 3], 3)).toBeNull();
  });
});

describe("저장된 진도 복구", () => {
  it("curIndex가 0이나 null이어도 외운 단어를 지키고 1번으로 돌아온다", () => {
    expect(normalizeProgress({ memoryList: [3, 5], curIndex: 0 }, 10)).toEqual({
      memoryList: [3, 5],
      curIndex: 1,
    });
    expect(normalizeProgress({ memoryList: [3], curIndex: null }, 10)).toEqual({
      memoryList: [3],
      curIndex: 1,
    });
  });

  it("정상 값은 그대로 둔다", () => {
    const progress = { memoryList: [1, 10], curIndex: 10 };
    expect(normalizeProgress(progress, 10)).toEqual(progress);
  });

  it("범위를 벗어나거나 겹친 번호와 깨진 값은 버린다", () => {
    expect(
      normalizeProgress({ memoryList: [0, 1, 1, 11, "2"], curIndex: 11 }, 10)
    ).toEqual({ memoryList: [1], curIndex: 1 });
    expect(normalizeProgress(null, 10)).toEqual({ memoryList: [], curIndex: 1 });
  });
});

it("암기하면 목록에 한 번만 넣고 다음 외울 단어로 간다", () => {
  expect(memorize({ memoryList: [2], curIndex: 1 }, 3)).toEqual({
    memoryList: [2, 1],
    curIndex: 3,
  });
  expect(memorize({ memoryList: [1, 2], curIndex: 3 }, 3)).toEqual({
    memoryList: [1, 2, 3],
    curIndex: 3,
  });
});
