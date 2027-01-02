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
  /** 급수마다 따로 받는다. 단어 파일을 동적 import하거나 주소에서 받는다 */
  load: () => Promise<{ default: Word[] }>;
}

/** 단어를 받지 않고도 알 수 있는 급수 정보 */
export interface LevelSummary {
  id: string;
  tone: Tone;
  total: number;
  firstWord: string;
}

export interface VoiceConfig {
  /** 음성 파일이 있는 주소. 파일은 <주소>/<목소리 id>/<예문 키>.mp3에 둔다 */
  baseUrl: string;
  /** 미리 듣기에 쓰는 예문. 단어 데이터에 있는 것이어야 음성이 있다 */
  sample: string;
  /** 첫 번째가 기본 목소리다 */
  options: { id: string; name: string; image: string; credit: string }[];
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
  /** 미리 만들어 둔 예문 음성. 없으면 브라우저 음성으로만 읽는다 */
  voices?: VoiceConfig;
  levels: LevelConfig[];
  /** 처음 온 사용자에게 권하는 급수 */
  startLevel: string;
}
