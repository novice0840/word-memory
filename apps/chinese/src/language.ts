import type { LanguageConfig } from "shared/types";

export const language: LanguageConfig = {
  title: "중국어 단어장",
  lang: "zh-CN",
  preferredVoice: "Google 普通话（中国大陆）",
  startLevel: "HSK1",
  levels: [
    {
      id: "HSK1",
      tone: "green",
      load: () => import("data/words/chinese/HSK_1_WORDS.json"),
    },
    {
      id: "HSK2",
      tone: "teal",
      load: () => import("data/words/chinese/HSK_2_WORDS.json"),
    },
    {
      id: "HSK3",
      tone: "blue",
      load: () => import("data/words/chinese/HSK_3_WORDS.json"),
    },
    {
      id: "HSK4",
      tone: "purple",
      load: () => import("data/words/chinese/HSK_4_WORDS.json"),
    },
    {
      id: "HSK5",
      tone: "ochre",
      load: () => import("data/words/chinese/HSK_5_WORDS.json"),
    },
    {
      id: "HSK6",
      tone: "red",
      load: () => import("data/words/chinese/HSK_6_WORDS.json"),
    },
  ],
};
