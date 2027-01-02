import { readFileSync } from "node:fs";

const WORDS = new URL("../../packages/data/words/japanese/", import.meta.url);

const stripTags = (html) => html.replace(/<[^>]*>/g, "");

// "映画館[交番]の前"의 대괄호는 바꿔 쓸 수 있는 말이라 함께 읽으면 문장이 깨진다
const dropAlternatives = (html) =>
  html.replace(/\[[^\]]*\]|［[^］]*］/g, "");

/** 화면에 보이는 문장 */
const toText = (html) => stripTags(html.replace(/<rt>.*?<\/rt>/g, "")).trim();

/** 후리가나대로 읽은 문장 */
const toReading = (html) => stripTags(html.replace(/<rb>.*?<\/rb>/g, "")).trim();

/** 음성 파일 이름. 글자가 같아도 읽는 법이 다르면 다른 파일이 된다 (cyrb53) */
export const getVoiceKey = (original) => {
  const source = `${toText(original)}|${toReading(original)}`;
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < source.length; i += 1) {
    const code = source.charCodeAt(i);
    h1 = Math.imul(h1 ^ code, 2654435761);
    h2 = Math.imul(h2 ^ code, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
};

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
export const getSentences = () => {
  const sentences = new Map();
  for (const level of ["N5", "N4", "N3", "N2", "N1"]) {
    const words = JSON.parse(
      readFileSync(new URL(`JLPT_${level}_WORDS.json`, WORDS), "utf8")
    );
    for (const { original } of words.flatMap((word) => word.sentences ?? [])) {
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
