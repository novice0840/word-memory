import n1 from "data/words/japanese/JLPT_N1_WORDS.json";
import n2 from "data/words/japanese/JLPT_N2_WORDS.json";
import n3 from "data/words/japanese/JLPT_N3_WORDS.json";
import n4 from "data/words/japanese/JLPT_N4_WORDS.json";
import n5 from "data/words/japanese/JLPT_N5_WORDS.json";

const hangul = /[가-힣]/;
const japanese = /[\u3040-\u30ff\u4e00-\u9fff]/;

it("일본어 예문의 원문과 해석이 뒤바뀌어 있지 않다", () => {
  const swapped = [n1, n2, n3, n4, n5]
    .flat()
    .flatMap(({ sentences }) => sentences ?? [])
    .filter(({ original }) => hangul.test(original) && !japanese.test(original));
  expect(swapped).toEqual([]);
});

// 진도는 단어 번호로 저장된다. 순서를 바꾸거나 중간에서 지우면 모든 사용자의 진도가 다른 단어로 밀린다.
it("단어 번호는 1부터 차례대로이고, 새 단어는 맨 뒤에 더한다", () => {
  for (const words of [n1, n2, n3, n4, n5]) {
    expect(words.map(({ id }) => id)).toEqual(words.map((_, i) => i + 1));
  }
});
