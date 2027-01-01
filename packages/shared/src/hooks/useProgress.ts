import { useMemo } from "react";
import type { LevelSummary } from "../types";
import { normalizeProgress, type Progress } from "../utils/progress";
import { parseJson, setLocalStorage, useLocalStorage } from "./useLocalStorage";

export const readProgress = ({ id, total }: LevelSummary) =>
  normalizeProgress(parseJson(localStorage.getItem(id)), total);

export const useProgress = ({ id, total }: LevelSummary) => {
  const stored = useLocalStorage(id);
  const progress = useMemo(
    () => normalizeProgress(parseJson(stored), total),
    [stored, total]
  );
  const save = (next: Progress) => setLocalStorage(id, next);
  return [progress, save] as const;
};
