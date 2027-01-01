import type { Word } from "../types";
import { cn } from "../lib/utils";
import { getMeanings, getWordText } from "../utils";

interface WordCardProps {
  word: Word;
  isFlipped: boolean;
  isMemorized: boolean;
  onFlip: () => void;
}

const getTextSize = (text: string) => {
  if (text.length <= 5) return "text-6xl sm:text-7xl";
  if (text.length <= 10) return "text-5xl";
  return "text-3xl";
};

const WordCard = ({ word, isFlipped, isMemorized, onFlip }: WordCardProps) => {
  const text = getWordText(word);

  return (
    <div className="card-stack">
      <span className="card-ring" aria-hidden />
      <button
        type="button"
        onClick={onFlip}
        aria-pressed={isFlipped}
        className="block w-full rounded-[1.25rem] [perspective:1400px]"
      >
        <span className="card-flip" data-flipped={isFlipped}>
          <span
            aria-hidden={isFlipped}
            className="card-face flex min-h-64 flex-col items-center justify-center gap-4 bg-card px-6 py-12 text-card-foreground"
          >
            <span className={cn("font-word leading-tight", getTextSize(text))}>
              {text}
            </span>
            <span className="text-sm text-muted-foreground">
              {isMemorized ? "외운 단어예요" : "눌러서 뜻 보기"}
            </span>
          </span>

          <span
            aria-hidden={!isFlipped}
            className="card-face card-back flex min-h-64 flex-col items-center justify-center gap-3 border-transparent bg-level px-6 py-12 text-level-foreground"
          >
            <span className="font-word text-2xl">{text}</span>
            {word.original && word.pronunciation && (
              <span className="text-lg">{word.pronunciation}</span>
            )}
            <span className="max-w-prose text-xl font-semibold leading-relaxed">
              {getMeanings(word).join(", ") || "뜻이 아직 없어요"}
            </span>
          </span>
        </span>
      </button>
    </div>
  );
};

export default WordCard;
