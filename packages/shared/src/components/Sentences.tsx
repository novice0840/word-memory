import { useEffect, useRef, useState } from "react";
import { ChevronDown, Volume2 } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import { useVoice } from "../hooks";
import { cn } from "../lib/utils";
import type { Sentence } from "../types";
import {
  extractReading,
  playVoice,
  preloadVoices,
  readSentence,
  removeFurigana,
  stopVoice,
  stripTags,
} from "../utils";

interface SentencesProps {
  sentences: Sentence[];
}

const Sentences = ({ sentences }: SentencesProps) => {
  const { lang, preferredVoice } = useLanguage();
  const { voiceId, rate, getUrl } = useVoice();
  const [openIndexes, setOpenIndexes] = useState<number[]>([]);
  const [readingIndex, setReadingIndex] = useState<number | null>(null);
  // 상태는 다음 렌더링에야 바뀌므로, 연달아 누른 클릭은 ref로 막는다
  const isReading = useRef(false);

  useEffect(() => {
    if (getUrl) preloadVoices(sentences.map(({ original }) => getUrl(original)));
    // getUrl은 렌더링마다 새로 만들어지므로 목소리가 바뀔 때만 다시 받는다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sentences, voiceId]);

  // 다음 단어로 넘어가면 읽던 예문을 멈춘다
  useEffect(() => stopVoice, []);

  if (!sentences?.length) return null;

  const isAllOpen = openIndexes.length === sentences.length;

  const toggle = (index: number) =>
    setOpenIndexes((prev) =>
      prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]
    );

  const read = async ({ original }: Sentence) => {
    if (getUrl) {
      try {
        return await playVoice(getUrl(original), rate);
      } catch (error) {
        console.warn("음성 파일을 재생하지 못해 브라우저 음성으로 읽습니다.", error);
      }
    }
    await readSentence(extractReading(original), lang, preferredVoice, rate);
  };

  const handleRead = async (sentence: Sentence, index: number) => {
    if (isReading.current) return;
    isReading.current = true;
    setReadingIndex(index);
    try {
      await read(sentence);
    } catch (error) {
      console.error("음성 읽기 오류:", error);
    } finally {
      isReading.current = false;
      setReadingIndex(null);
    }
  };

  return (
    <section aria-labelledby="sentences-title">
      <div className="mb-1 flex items-center justify-between">
        <h2 id="sentences-title" className="text-lg font-bold">
          예문
        </h2>
        <button
          type="button"
          className="-mr-2 rounded-md px-2 py-2 text-sm text-muted-foreground hover:text-foreground"
          onClick={() =>
            setOpenIndexes(isAllOpen ? [] : sentences.map((_, i) => i))
          }
        >
          {isAllOpen ? "해석 모두 접기" : "해석 모두 보기"}
        </button>
      </div>
      <ul>
        {sentences.map((sentence, index) => {
          const isOpen = openIndexes.includes(index);
          const isCurrent = readingIndex === index;
          return (
            <li key={index} className="flex items-start gap-1 border-t py-1">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggle(index)}
                className="flex min-h-11 flex-1 items-start gap-3 rounded-md py-2 text-left"
              >
                <ChevronDown
                  aria-hidden
                  className={cn(
                    "mt-1.5 size-4 shrink-0 text-muted-foreground",
                    isOpen && "rotate-180"
                  )}
                />
                <span>
                  {/* 저장소에 들어 있는 단어 데이터의 <ruby> 태그만 그린다 */}
                  <span
                    lang={lang}
                    className="font-sentence text-lg leading-relaxed"
                    dangerouslySetInnerHTML={{
                      __html: isOpen
                        ? sentence.original
                        : removeFurigana(sentence.original),
                    }}
                  />
                  {isOpen && (
                    <span className="mt-1 block text-muted-foreground">
                      {sentence.pronunciation && (
                        <span className="block">{sentence.pronunciation}</span>
                      )}
                      {stripTags(sentence.korean)}
                    </span>
                  )}
                </span>
              </button>
              <button
                type="button"
                aria-label={isCurrent ? "재생 중" : `예문 ${index + 1} 듣기`}
                disabled={readingIndex !== null}
                onClick={() => handleRead(sentence, index)}
                className={cn(
                  "mt-1 grid size-11 shrink-0 place-items-center rounded-full text-level hover:bg-muted",
                  isCurrent
                    ? "bg-level text-level-foreground hover:bg-level"
                    : "disabled:opacity-40"
                )}
              >
                <Volume2 aria-hidden className="size-5" />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

export default Sentences;
