import {
  HSK_1_WORDS,
  HSK_2_WORDS,
  HSK_3_WORDS,
  HSK_4_WORDS,
  HSK_5_WORDS,
  HSK_6_WORDS,
} from "data";
import type { LanguageConfig } from "shared/types";

export const language: LanguageConfig = {
  title: "중국어 단어장",
  lang: "zh-CN",
  preferredVoice: "Google 普通话（中国大陆）",
  startLevel: "HSK1",
  levels: [
    { id: "HSK1", tone: "green", words: HSK_1_WORDS },
    { id: "HSK2", tone: "teal", words: HSK_2_WORDS },
    { id: "HSK3", tone: "blue", words: HSK_3_WORDS },
    { id: "HSK4", tone: "purple", words: HSK_4_WORDS },
    { id: "HSK5", tone: "ochre", words: HSK_5_WORDS },
    { id: "HSK6", tone: "red", words: HSK_6_WORDS },
  ],
};
