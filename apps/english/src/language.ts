import { TOEFL_WORDS, TOEIC_WORDS } from "data";
import type { LanguageConfig } from "shared/types";

export const language: LanguageConfig = {
  title: "영어 단어장",
  lang: "en-US",
  preferredVoice: "Google US English",
  startLevel: "TOEIC",
  levels: [
    { id: "TOEIC", tone: "blue", words: TOEIC_WORDS },
    { id: "TOEFL", tone: "red", words: TOEFL_WORDS },
  ],
};
