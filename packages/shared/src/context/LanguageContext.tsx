import { createContext, useContext } from "react";
import type { LanguageConfig } from "../types";

const LanguageContext = createContext<LanguageConfig | undefined>(undefined);

export const LanguageProvider = LanguageContext.Provider;

export const useLanguage = () => {
  const language = useContext(LanguageContext);
  if (!language) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return language;
};
