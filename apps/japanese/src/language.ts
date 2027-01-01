import {
  JLPT_N1_WORDS,
  JLPT_N2_WORDS,
  JLPT_N3_WORDS,
  JLPT_N4_WORDS,
  JLPT_N5_WORDS,
} from "data";
import type { LanguageConfig } from "shared/types";

export const language: LanguageConfig = {
  title: "일본어 단어장",
  lang: "ja-JP",
  preferredVoice: "Microsoft Haruka - Japanese (Japan)",
  startLevel: "N5",
  levels: [
    { id: "N1", tone: "red", words: JLPT_N1_WORDS },
    { id: "N2", tone: "purple", words: JLPT_N2_WORDS },
    { id: "N3", tone: "blue", words: JLPT_N3_WORDS },
    { id: "N4", tone: "teal", words: JLPT_N4_WORDS },
    { id: "N5", tone: "green", words: JLPT_N5_WORDS },
  ],
};
