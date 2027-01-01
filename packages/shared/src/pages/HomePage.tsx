"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ProgressBar, Settings } from "../components";
import { Button } from "../components/ui";
import { useLanguage } from "../context/LanguageContext";
import { parseJson, useLocalStorage, useProgress } from "../hooks";
import { login, useAccount } from "../sync";
import type { LevelSummary } from "../types";
import { LAST_WORD_KEY, type LastWord } from "../constants";

const ContinueCard = ({
  level,
  lastWord,
}: {
  level: LevelSummary;
  lastWord: LastWord | null;
}) => {
  const { lang } = useLanguage();
  const [{ memoryList, curIndex }] = useProgress(level);
  const isNew = memoryList.length === 0 && curIndex === 1;
  // 표기를 저장하기 전 버전에서 온 사용자는 어느 단어인지 모르므로 급수를 보여 준다
  const text =
    curIndex === 1
      ? level.firstWord
      : lastWord?.index === curIndex
        ? lastWord.text
        : level.id;

  return (
    <Link
      href={`/words/${level.id}`}
      className={`tone-${level.tone} card-stack block rounded-[1.25rem]`}
    >
      <span className="card-ring" aria-hidden />
      <span className="flex min-h-64 flex-col items-center justify-center gap-5 rounded-[1.25rem] bg-level px-6 py-12 text-center text-level-foreground">
        <span lang={lang} className="font-word text-5xl leading-tight">
          {text}
        </span>
        <span className="text-lg font-semibold">
          {level.id} {isNew ? "시작하기" : "이어서 외우기"}
        </span>
      </span>
    </Link>
  );
};

const LevelRow = ({ level }: { level: LevelSummary }) => {
  const [{ memoryList }] = useProgress(level);
  const { total } = level;

  return (
    <li className={`tone-${level.tone}`}>
      <Link
        href={`/words/${level.id}`}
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

const LoginHint = () => {
  const account = useAccount();
  const [isFailed, setIsFailed] = useState(false);

  // 로그인에 실패하면 서버가 ?login=failed를 붙여 돌려보낸다
  useEffect(() => {
    if (!location.search.includes("login=failed")) return;
    setIsFailed(true);
    history.replaceState(history.state, "", location.pathname);
  }, []);

  if (account !== "guest") return null;
  return (
    <div className="mt-6 border-t pt-5">
      <p role={isFailed ? "alert" : undefined} className="text-muted-foreground">
        {isFailed
          ? "로그인하지 못했어요. 다시 시도해 주세요."
          : "로그인하면 휴대폰과 PC에서 이어서 외울 수 있어요."}
      </p>
      <Button variant="outline" className="mt-3 h-11" onClick={login}>
        Google로 로그인
      </Button>
    </div>
  );
};

const HomePage = () => {
  const { title, levels, startLevel } = useLanguage();
  const lastWord = parseJson(useLocalStorage(LAST_WORD_KEY)) as LastWord | null;
  const current =
    levels.find(({ id }) => id === lastWord?.level) ??
    levels.find(({ id }) => id === startLevel) ??
    levels[0];

  return (
    <div className="mx-auto max-w-5xl px-5 pb-12">
      <header className="flex items-center justify-between py-4">
        <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
        <Settings />
      </header>
      <main className="grid items-start gap-10 pt-4 lg:grid-cols-2 lg:gap-16 lg:pt-10">
        <ContinueCard
          level={current}
          lastWord={lastWord?.level === current.id ? lastWord : null}
        />
        <div>
          <ul className="-mx-3">
            {levels.map((level) => (
              <LevelRow key={level.id} level={level} />
            ))}
          </ul>
          <LoginHint />
        </div>
      </main>
    </div>
  );
};

export default HomePage;
