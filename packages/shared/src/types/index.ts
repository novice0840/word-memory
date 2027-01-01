export interface Sentence {
  korean: string;
  original: string;
  pronunciation?: string;
}

export interface Word {
  /** 뜻이 없는 단어도 있다 */
  koreans: string[] | null;
  pronunciation?: string;
  original?: string | null;
  sentences: Sentence[];
}

// 색 이름은 styles.css의 .tone-* 클래스와 짝을 이룬다
export type Tone = "green" | "teal" | "blue" | "purple" | "red" | "ochre";

export interface LevelConfig {
  id: string;
  tone: Tone;
  /** 급수마다 따로 받도록 동적 import로 넘긴다 */
  load: () => Promise<{ default: Word[] }>;
}

/** 단어를 받지 않고도 알 수 있는 급수 정보 */
export interface LevelSummary {
  id: string;
  tone: Tone;
  total: number;
  firstWord: string;
}

export interface LanguageConfig {
  title: string;
  /** HTML lang 속성과 음성 합성에 함께 쓴다 (예: ja-JP) */
  lang: string;
  preferredVoice: string;
  levels: LevelConfig[];
  /** 처음 온 사용자에게 권하는 급수 */
  startLevel: string;
}
