"use client";

import { createContext, useContext } from "react";
import type { LanguageConfig, LevelSummary, Word } from "../types";

export interface LanguageContextValue extends Omit<LanguageConfig, "levels"> {
  levels: LevelSummary[];
  load: (levelId: string) => Promise<Word[]>;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(
  undefined
);

export const LanguageProvider = LanguageContext.Provider;

export const useLanguage = () => {
  const language = useContext(LanguageContext);
  if (!language) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return language;
};

/** 앱의 언어 설정과 빌드할 때 뽑아 둔 급수 요약을 합친다 */
export const createLanguageValue = (
  { levels: configs, ...language }: LanguageConfig,
  levels: LevelSummary[]
): LanguageContextValue => ({
  ...language,
  levels,
  load: async (levelId) => {
    const config = configs.find(({ id }) => id === levelId);
    if (!config) throw new Error(`없는 급수입니다: ${levelId}`);
    return (await config.load()).default;
  },
});
