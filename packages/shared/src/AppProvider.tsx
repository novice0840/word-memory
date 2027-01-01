"use client";

import { useEffect, type ReactNode } from "react";
import MoveProgress from "./components/MoveProgress";
import { DialogProvider, LanguageProvider, type LanguageContextValue } from "./context";
import { startSync } from "./sync";
import { watchSystemTheme } from "./utils";

export const AppProvider = ({
  value,
  children,
}: {
  value: LanguageContextValue;
  children: ReactNode;
}) => {
  useEffect(watchSystemTheme, []);
  useEffect(() => startSync(value), [value]);
  return (
    <LanguageProvider value={value}>
      <DialogProvider>
        <MoveProgress />
        {children}
      </DialogProvider>
    </LanguageProvider>
  );
};
