"use client";

import { useEffect, type ReactNode } from "react";
import { DialogProvider, LanguageProvider, type LanguageContextValue } from "./context";
import { watchSystemTheme } from "./utils";

export const AppProvider = ({
  value,
  children,
}: {
  value: LanguageContextValue;
  children: ReactNode;
}) => {
  useEffect(watchSystemTheme, []);
  return (
    <LanguageProvider value={value}>
      <DialogProvider>{children}</DialogProvider>
    </LanguageProvider>
  );
};
