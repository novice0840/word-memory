import type { Word } from "../types";

/** 화면에 크게 보여 줄 표기. 한자가 없는 단어는 발음이 곧 표기다 */
export const getWordText = ({
  original,
  pronunciation,
}: Pick<Word, "original" | "pronunciation">) =>
  original ? original.split("·").join(", ") : pronunciation ?? "";

export const stripTags = (text: string) => text.replace(/<[^>]*>/g, "");

// 사전에서 가져온 뜻에는 HTML 태그 조각이 남아 있는 것이 있다
export const getMeanings = ({ koreans }: Word) =>
  (koreans ?? []).map((korean) => stripTags(korean).trim()).filter(Boolean);

/** 후리가나를 뺀 문장 */
export const removeFurigana = (html: string) =>
  stripTags(html.replace(/<rt>.*?<\/rt>/g, ""));

/** 한자 대신 후리가나를 읽는 문장 */
export const extractReading = (html: string) =>
  stripTags(html.replace(/<rb>.*?<\/rb>/g, ""));
