import {
  FRENCH_A1_WORDS,
  FRENCH_A2_WORDS,
  FRENCH_B1_WORDS,
  FRENCH_B2_WORDS,
  FRENCH_C1_WORDS,
  FRENCH_C2_WORDS,
} from "data";
import type { LanguageConfig } from "shared/types";

export const language: LanguageConfig = {
  title: "프랑스어 단어장",
  lang: "fr-FR",
  preferredVoice: "Google français",
  startLevel: "A1",
  levels: [
    { id: "A1", tone: "green", words: FRENCH_A1_WORDS },
    { id: "A2", tone: "teal", words: FRENCH_A2_WORDS },
    { id: "B1", tone: "blue", words: FRENCH_B1_WORDS },
    { id: "B2", tone: "purple", words: FRENCH_B2_WORDS },
    { id: "C1", tone: "ochre", words: FRENCH_C1_WORDS },
    { id: "C2", tone: "red", words: FRENCH_C2_WORDS },
  ],
};
