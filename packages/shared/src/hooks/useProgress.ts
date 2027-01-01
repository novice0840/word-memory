import { useMemo } from "react";
import type { Level } from "../types";
import { normalizeProgress, type Progress } from "../utils/progress";
import { parseJson, setLocalStorage, useLocalStorage } from "./useLocalStorage";

export const readProgress = ({ id, words }: Level) =>
  normalizeProgress(parseJson(localStorage.getItem(id)), words.length);

export const useProgress = (level: Level) => {
  const stored = useLocalStorage(level.id);
  const progress = useMemo(
    () => normalizeProgress(parseJson(stored), level.words.length),
    [stored, level]
  );
  const save = (next: Progress) => setLocalStorage(level.id, next);
  return [progress, save] as const;
};
