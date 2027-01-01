import { memo, useLayoutEffect, useMemo, useRef } from "react";
import { Check } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import { cn } from "../lib/utils";
import type { Word } from "../types";
import { getWordText } from "../utils";

interface WordListProps {
  levelId: string;
  words: Word[];
  memoryList: number[];
  curIndex: number;
  onSelect: (index: number) => void;
}

const WordList = ({ levelId, words, memoryList, curIndex, onSelect }: WordListProps) => {
  const { lang } = useLanguage();
  const listRef = useRef<HTMLOListElement>(null);
  const memorized = useMemo(() => new Set(memoryList), [memoryList]);

  // 현재 단어가 목록 가운데 오게 한다. scrollIntoView는 페이지까지 움직여서 쓰지 않는다
  useLayoutEffect(() => {
    const list = listRef.current;
    const item = list?.children[curIndex - 1] as HTMLElement | undefined;
    if (!list || !item) return;
    list.scrollTop = item.offsetTop - (list.clientHeight - item.offsetHeight) / 2;
  }, [curIndex, words]);

  return (
    <ol
      ref={listRef}
      aria-label={`${levelId} 단어 목록`}
      className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain"
    >
      {words.map((word, i) => {
        // 단어 번호는 1부터 센다
        const index = i + 1;
        const isCurrent = index === curIndex;
        return (
          <li key={index}>
            <button
              type="button"
              aria-current={isCurrent || undefined}
              onClick={() => onSelect(index)}
              className={cn(
                "flex min-h-11 w-full items-center gap-3 rounded-md px-3 py-2 text-left text-lg -outline-offset-2 hover:bg-muted",
                isCurrent && "bg-level text-level-foreground hover:bg-level"
              )}
            >
              <span lang={lang} className="font-sentence flex-1">
                {getWordText(word)}
              </span>
              {memorized.has(index) && (
                <Check
                  aria-label="외운 단어"
                  className={cn("size-5 shrink-0", !isCurrent && "text-level")}
                />
              )}
            </button>
          </li>
        );
      })}
    </ol>
  );
};

export default memo(WordList);
