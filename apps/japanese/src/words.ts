import { getWordText } from "shared/document";
import type { LevelSummary } from "shared/types";
import { language } from "./language";

// 누구나 볼 수 있는 정보라서, 주소를 정하지 않은 미리보기 배포와 로컬에서는 운영 API에서 받는다
const WORDS_URL = `${
  process.env.NEXT_PUBLIC_API_URL ?? "https://word-api.magnolia0840.com"
}/words/japanese`;

const request = async (url: string) => {
  const response = await fetch(url);
  // 여기서 실패하면 빌드를 멈추거나, 저장해 둔 이전 것을 계속 쓴다
  if (!response.ok) throw new Error(`단어를 받지 못했습니다: ${response.status} ${url}`);
  return response;
};

/** 급수의 단어 목록(JSON). 서버에서만 쓴다 */
export const fetchWords = async (level: string) =>
  (await request(`${WORDS_URL}/${level}`)).text();

/** 첫 화면에 필요한 급수 정보. 서버에서만 쓴다 */
export const fetchLevels = async (): Promise<LevelSummary[]> => {
  const levels = (await (await request(WORDS_URL)).json()) as {
    level: string;
    total: number;
    firstWord: { original: string | null; pronunciation: string };
  }[];
  return language.levels.map(({ id, tone }) => {
    const found = levels.find(({ level }) => level === id);
    if (!found) throw new Error(`단어가 없는 급수입니다: ${id}`);
    return { id, tone, total: found.total, firstWord: getWordText(found.firstWord) };
  });
};
