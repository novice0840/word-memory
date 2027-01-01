"use client";

import { useMemo, type ReactNode } from "react";
import { AppProvider, createLanguageValue } from "shared";
import type { LevelSummary } from "shared/types";
import { language } from "../language";

// 급수마다 단어를 받는 함수는 서버에서 넘길 수 없어서, 언어 설정을 브라우저 쪽에서도 읽는다
export const Providers = ({
  levels,
  children,
}: {
  levels: LevelSummary[];
  children: ReactNode;
}) => {
  const value = useMemo(() => createLanguageValue(language, levels), [levels]);
  return <AppProvider value={value}>{children}</AppProvider>;
};
