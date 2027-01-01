import { Link } from "react-router-dom";
import { ProgressBar, Settings } from "../components";
import { useLanguage } from "../context/LanguageContext";
import { parseJson, useLocalStorage, useProgress } from "../hooks";
import type { Level } from "../types";
import { getWordText } from "../utils";
import { LAST_LEVEL_KEY } from "../constants";

const ContinueCard = ({ level }: { level: Level }) => {
  const { lang } = useLanguage();
  const [{ memoryList, curIndex }] = useProgress(level);
  const isNew = memoryList.length === 0 && curIndex === 1;

  return (
    <Link
      to={`/words/${level.id}`}
      className={`tone-${level.tone} card-stack block rounded-[1.25rem]`}
    >
      <span className="card-ring" aria-hidden />
      <span className="flex min-h-64 flex-col items-center justify-center gap-5 rounded-[1.25rem] bg-level px-6 py-12 text-center text-level-foreground">
        <span lang={lang} className="font-word text-5xl leading-tight">
          {getWordText(level.words[curIndex - 1])}
        </span>
        <span className="text-lg font-semibold">
          {level.id} {isNew ? "시작하기" : "이어서 외우기"}
        </span>
      </span>
    </Link>
  );
};

const LevelRow = ({ level }: { level: Level }) => {
  const [{ memoryList }] = useProgress(level);
  const total = level.words.length;

  return (
    <li className={`tone-${level.tone}`}>
      <Link
        to={`/words/${level.id}`}
        className="block rounded-lg px-3 py-3.5 hover:bg-muted"
      >
        <span className="mb-2 flex items-baseline justify-between">
          <span className="text-xl font-bold text-level">{level.id}</span>
          <span className="tabular-nums text-muted-foreground">
            {memoryList.length.toLocaleString()} / {total.toLocaleString()}
          </span>
        </span>
        <ProgressBar
          value={memoryList.length}
          total={total}
          label={`${level.id} 외운 단어`}
        />
      </Link>
    </li>
  );
};

const HomePage = () => {
  const { title, levels, startLevel } = useLanguage();
  const lastLevel = parseJson(useLocalStorage(LAST_LEVEL_KEY));
  const current =
    levels.find(({ id }) => id === lastLevel) ??
    levels.find(({ id }) => id === startLevel) ??
    levels[0];

  return (
    <div className="mx-auto max-w-5xl px-5 pb-12">
      <header className="flex items-center justify-between py-4">
        <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
        <Settings />
      </header>
      <main className="grid items-start gap-10 pt-4 lg:grid-cols-2 lg:gap-16 lg:pt-10">
        <ContinueCard level={current} />
        <ul className="-mx-3">
          {levels.map((level) => (
            <LevelRow key={level.id} level={level} />
          ))}
        </ul>
      </main>
    </div>
  );
};

export default HomePage;
