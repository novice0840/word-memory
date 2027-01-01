import { useMemo } from "react";
import { saveProgress } from "../sync/state";
import type { LevelSummary } from "../types";
import { normalizeProgress, type Progress } from "../utils/progress";
import { parseJson, useLocalStorage } from "./useLocalStorage";

export const useProgress = (level: LevelSummary) => {
  const { id, total } = level;
  const stored = useLocalStorage(id);
  const progress = useMemo(
    () => normalizeProgress(parseJson(stored), total),
    [stored, total]
  );
  const save = (next: Progress) => saveProgress(level, next);
  return [progress, save] as const;
};
