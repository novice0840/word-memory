export * from "./message";

/** 마지막으로 본 단어. 메인 화면이 단어 데이터를 받지 않고도 보여 줄 수 있게 표기까지 저장한다 */
export const LAST_WORD_KEY = "lastWord";

export interface LastWord {
  level: string;
  index: number;
  text: string;
}
