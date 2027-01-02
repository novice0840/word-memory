"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowLeft, ArrowRight, House, List, X } from "lucide-react";
import {
  ProgressBar,
  Sentences,
  Settings,
  WordCard,
  WordList,
} from "../components";
import { Button } from "../components/ui";
import { LAST_WORD_KEY } from "../constants";
import { useDialog } from "../context/DialogContext";
import { useLanguage } from "../context/LanguageContext";
import { setLocalStorage, useMediaQuery, useProgress, useWords } from "../hooks";
import type { LevelSummary } from "../types";
import {
  getNextIndex,
  getNextUnmemorizedIndex,
  getPrevIndex,
  getWordText,
  memorize,
} from "../utils";
import ErrorPage from "./ErrorPage";

const iconButton =
  "grid size-11 place-items-center rounded-full hover:bg-muted";

// 마우스로 누른 버튼에 포커스가 남으면 이어서 누른 Space가 카드 대신 그 버튼을 누른다
const keepFocus = (event: React.MouseEvent) => event.preventDefault();

const Study = ({ level }: { level: LevelSummary }) => {
  const router = useRouter();
  const words = useWords(level.id);
  const { open } = useDialog();
  const isWide = useMediaQuery("(min-width: 1024px)");
  const [progress, saveProgress] = useProgress(level);
  // 다른 기기의 위치를 받아 단어가 바뀌어도 뒷면이 먼저 보이지 않게, 뒤집은 단어를 기억한다
  const [flippedIndex, setFlippedIndex] = useState<number | null>(null);
  const [isListOpen, setIsListOpen] = useState(false);

  const { memoryList, curIndex } = progress;
  const { total } = level;
  const isFlipped = flippedIndex === curIndex;
  const word = words?.[curIndex - 1];
  const text = word && getWordText(word);
  const isAllMemorized = memoryList.length === total;

  const goTo = (index: number) => {
    setFlippedIndex(null);
    saveProgress({ memoryList, curIndex: index });
  };
  const goPrev = () => goTo(getPrevIndex(curIndex, total));
  const goNext = () => goTo(getNextIndex(curIndex, total));
  const flip = () => setFlippedIndex(isFlipped ? null : curIndex);

  const handleAgain = () => {
    const next = getNextUnmemorizedIndex(curIndex, memoryList, total);
    if (next !== null) goTo(next);
  };

  const handleMemorized = () => {
    if (isAllMemorized) return;
    const next = memorize(progress, total);
    setFlippedIndex(null);
    saveProgress(next);
    if (next.memoryList.length === total) {
      open({
        title: `${level.id} 단어를 모두 외웠어요`,
        description: `${total.toLocaleString()}개를 다 외웠어요. 홈에서 다음 급수를 골라 보세요.`,
        confirmLabel: "홈으로",
        onConfirmClick: () => router.push("/"),
      });
    }
  };

  const handleSelect = (index: number) => {
    goTo(index);
    setIsListOpen(false);
  };

  useEffect(() => {
    if (text === undefined) return;
    setLocalStorage(LAST_WORD_KEY, { level: level.id, index: curIndex, text });
  }, [level.id, curIndex, text]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!words) return;
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      const target = event.target as HTMLElement;
      if (target.closest('[role="dialog"], input')) return;

      if (event.key === " ") {
        // 포커스된 버튼은 브라우저가 알아서 누른다
        if (target.closest("button, a")) return;
        event.preventDefault();
        flip();
      } else if (event.key === "ArrowLeft") goPrev();
      else if (event.key === "ArrowRight") goNext();
      else if (event.key === "1") handleAgain();
      else if (event.key === "2") handleMemorized();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const list = words && (
    <WordList
      levelId={level.id}
      words={words}
      memoryList={memoryList}
      curIndex={curIndex}
      onSelect={handleSelect}
    />
  );

  return (
    <div
      className={`tone-${level.tone} mx-auto flex min-h-dvh max-w-5xl flex-col px-5`}
    >
      <header className="grid grid-cols-[1fr_auto_1fr] items-center py-3">
        <Link href="/" aria-label="홈" className={`${iconButton} -ml-2.5`}>
          <House aria-hidden className="size-6" />
        </Link>
        <h1 className="text-xl font-extrabold text-level">{level.id}</h1>
        <div className="flex items-center justify-end">
          {!isWide && (
            <Dialog.Root open={isListOpen} onOpenChange={setIsListOpen}>
              <Dialog.Trigger aria-label="단어 목록" className={iconButton}>
                <List aria-hidden className="size-6" />
              </Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50" />
                <Dialog.Content
                  aria-describedby={undefined}
                  className={`tone-${level.tone} fixed inset-y-0 right-0 z-50 flex w-80 max-w-[85vw] flex-col bg-background p-3`}
                >
                  <div className="flex items-center justify-between pl-3">
                    <Dialog.Title className="text-lg font-bold">
                      단어 목록
                    </Dialog.Title>
                    <Dialog.Close aria-label="닫기" className={iconButton}>
                      <X aria-hidden className="size-5" />
                    </Dialog.Close>
                  </div>
                  {list}
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>
          )}
          <Settings />
        </div>
      </header>

      <div className="flex flex-1 gap-14">
        {isWide && (
          <aside className="sticky top-4 flex h-[calc(100dvh-6rem)] w-64 shrink-0 flex-col">
            {list}
          </aside>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="mb-5">
            <div className="mb-1 flex items-center justify-between">
              <button
                type="button"
                aria-label="이전 단어"
                onMouseDown={keepFocus}
                onClick={goPrev}
                className={`${iconButton} -ml-2.5`}
              >
                <ArrowLeft aria-hidden className="size-6" />
              </button>
              <p className="text-center tabular-nums text-muted-foreground">
                <span className="font-semibold text-foreground">
                  {curIndex.toLocaleString()}
                </span>
                번째 단어, {memoryList.length.toLocaleString()} /{" "}
                {total.toLocaleString()} 외움
              </p>
              <button
                type="button"
                aria-label="다음 단어"
                onMouseDown={keepFocus}
                onClick={goNext}
                className={`${iconButton} -mr-2.5`}
              >
                <ArrowRight aria-hidden className="size-6" />
              </button>
            </div>
            <ProgressBar
              value={memoryList.length}
              total={total}
              label={`${level.id} 외운 단어`}
            />
          </div>

          {/* key로 단어마다 새로 만들어, 뒤집힌 채로 다음 단어의 뜻이 비치지 않게 한다 */}
          <main key={curIndex} className="flex-1 space-y-8 pb-8">
            {word ? (
              <>
                <WordCard
                  word={word}
                  isFlipped={isFlipped}
                  isMemorized={memoryList.includes(curIndex)}
                  onFlip={flip}
                />
                <Sentences sentences={word.sentences} />
              </>
            ) : (
              <div className="card-stack" role="status">
                <span className="card-ring" aria-hidden />
                <div className="grid min-h-64 place-items-center rounded-[1.25rem] border bg-card text-muted-foreground">
                  단어를 불러오고 있어요
                </div>
              </div>
            )}
          </main>

          <div className="sticky bottom-0 bg-background pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
            {isAllMemorized ? (
              <p className="py-3 text-center font-semibold text-level">
                이 급수의 단어를 모두 외웠어요
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <Button
                  variant="secondary"
                  disabled={!words}
                  onMouseDown={keepFocus}
                  onClick={handleAgain}
                  className="h-14 text-base font-semibold"
                >
                  다시 외우기
                </Button>
                <Button
                  disabled={!words}
                  onMouseDown={keepFocus}
                  onClick={handleMemorized}
                  className="h-14 bg-level text-base font-semibold text-level-foreground hover:bg-level hover:brightness-110"
                >
                  암기 완료
                </Button>
              </div>
            )}
            {isWide && (
              <p className="pt-3 text-center text-sm text-muted-foreground">
                Space 뒤집기, ← → 이동, 1 다시 외우기, 2 암기 완료
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const StudyPage = ({ levelId }: { levelId: string }) => {
  const { levels } = useLanguage();
  const level = levels.find(({ id }) => id === levelId);

  return level ? <Study key={level.id} level={level} /> : <ErrorPage />;
};

export default StudyPage;
