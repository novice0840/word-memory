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
  /** 서버에 진도를 저장할 때 쓰는 이름. 없으면 회원 기능을 쓰지 않는다 */
  language?: string;
  /** 주소를 옮긴 앱이면 예전 주소에서 새 주소로 진도를 가져가게 안내한다 */
  moved?: { from: string; to: string };
  title: string;
  /** HTML lang 속성과 음성 합성에 함께 쓴다 (예: ja-JP) */
  lang: string;
  preferredVoice: string;
  levels: LevelConfig[];
  /** 처음 온 사용자에게 권하는 급수 */
  startLevel: string;
}
