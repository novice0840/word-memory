import type { LanguageConfig } from "shared/types";

export const language: LanguageConfig = {
  language: "japanese",
  moved: {
    from: "https://japanese-word-memory.vercel.app",
    to: "https://japanese-word.magnolia0840.com",
  },
  title: "일본어 단어장",
  lang: "ja-JP",
  preferredVoice: "Microsoft Haruka - Japanese (Japan)",
  startLevel: "N5",
  levels: [
    {
      id: "N1",
      tone: "red",
      load: () => import("data/words/japanese/JLPT_N1_WORDS.json"),
    },
    {
      id: "N2",
      tone: "purple",
      load: () => import("data/words/japanese/JLPT_N2_WORDS.json"),
    },
    {
      id: "N3",
      tone: "blue",
      load: () => import("data/words/japanese/JLPT_N3_WORDS.json"),
    },
    {
      id: "N4",
      tone: "teal",
      load: () => import("data/words/japanese/JLPT_N4_WORDS.json"),
    },
    {
      id: "N5",
      tone: "green",
      load: () => import("data/words/japanese/JLPT_N5_WORDS.json"),
    },
  ],
};
