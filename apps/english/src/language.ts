import type { LanguageConfig } from "shared/types";

export const language: LanguageConfig = {
  title: "영어 단어장",
  lang: "en-US",
  preferredVoice: "Google US English",
  startLevel: "TOEIC",
  levels: [
    {
      id: "TOEIC",
      tone: "blue",
      load: () => import("data/words/english/TOEIC_WORDS.json"),
    },
    {
      id: "TOEFL",
      tone: "red",
      load: () => import("data/words/english/TOEFL_WORDS.json"),
    },
  ],
};
