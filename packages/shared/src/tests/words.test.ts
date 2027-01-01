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
