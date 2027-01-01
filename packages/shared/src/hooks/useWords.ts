import { useEffect, useState } from "react";
import { useLanguage } from "../context/LanguageContext";
import type { Word } from "../types";

/** 급수의 단어를 받는다. 받는 동안은 null이고, 실패하면 에러 화면으로 넘긴다 */
export const useWords = (levelId: string) => {
  const { load } = useLanguage();
  const [words, setWords] = useState<Word[] | null>(null);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    let isCurrent = true;
    load(levelId).then(
      (loaded) => isCurrent && setWords(loaded),
      (reason) => isCurrent && setError(reason ?? new Error("단어를 받지 못했습니다."))
    );
    return () => {
      isCurrent = false;
    };
  }, [load, levelId]);

  if (error) throw error;
  return words;
};
