import { getVoiceKey } from "../../packages/shared/src/utils/voice.ts";
import {
  extractReading,
  removeFurigana,
} from "../../packages/shared/src/utils/word.ts";

const WORDS = "https://word-api.magnolia0840.com/words/japanese";

// "映画館[交番]の前"의 대괄호는 바꿔 쓸 수 있는 말이라 함께 읽으면 문장이 깨진다
const dropAlternatives = (html) =>
  html.replace(/\[[^\]]*\]|［[^］]*］/g, "");

/** 화면에 보이는 문장 */
const toText = (html) => removeFurigana(html).trim();

/** 후리가나대로 읽은 문장 */
const toReading = (html) => extractReading(html).trim();

/** 문장을 후리가나가 달린 부분과 아닌 부분으로 나눈다 */
const toParts = (html) =>
  html
    .split(/(<ruby>.*?<\/ruby>)/)
    .map((part) => ({
      text: toText(part),
      reading: part.startsWith("<ruby>") ? toReading(part) : null,
    }))
    .filter(({ text }) => text);

/** 급수와 단어를 통틀어 서로 다른 예문 목록 */
export const getSentences = async () => {
  const sentences = new Map();
  for (const level of ["N5", "N4", "N3", "N2", "N1"]) {
    const response = await fetch(`${WORDS}/${level}`);
    if (!response.ok) throw new Error(`단어를 받지 못했다: ${response.status}`);
    const words = await response.json();
    for (const { original } of words.flatMap((word) => word.sentences)) {
      const key = getVoiceKey(original);
      const source = `${toText(original)}|${toReading(original)}`;
      const known = sentences.get(key);
      if (known && known.source !== source) throw new Error(`키가 겹친다: ${key}`);
      if (!known)
        sentences.set(key, {
          key,
          source,
          level,
          text: toText(original),
          parts: toParts(dropAlternatives(original)),
        });
    }
  }
  return [...sentences.values()];
};
