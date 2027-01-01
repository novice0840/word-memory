import type { LanguageConfig } from "shared/types";

export const language: LanguageConfig = {
  title: "프랑스어 단어장",
  lang: "fr-FR",
  preferredVoice: "Google français",
  startLevel: "A1",
  levels: [
    {
      id: "A1",
      tone: "green",
      load: () => import("data/words/french/FRENCH_A1_WORDS.json"),
    },
    {
      id: "A2",
      tone: "teal",
      load: () => import("data/words/french/FRENCH_A2_WORDS.json"),
    },
    {
      id: "B1",
      tone: "blue",
      load: () => import("data/words/french/FRENCH_B1_WORDS.json"),
    },
    {
      id: "B2",
      tone: "purple",
      load: () => import("data/words/french/FRENCH_B2_WORDS.json"),
    },
    {
      id: "C1",
      tone: "ochre",
      load: () => import("data/words/french/FRENCH_C1_WORDS.json"),
    },
    {
      id: "C2",
      tone: "red",
      load: () => import("data/words/french/FRENCH_C2_WORDS.json"),
    },
  ],
};
