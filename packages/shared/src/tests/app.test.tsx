import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useSyncExternalStore, type ComponentProps } from "react";
import { AppProvider } from "../AppProvider";
import { createLanguageValue } from "../context/LanguageContext";
import { summarizeLevels } from "../RootDocument";
import { HomePage, StudyPage } from "../pages";
import type { LanguageConfig, Word } from "../types";

const word = (original: string, korean: string) => ({
  original,
  pronunciation: `${original}-발음`,
  koreans: [korean],
  sentences: [
    {
      original: `<ruby><rb>${original}</rb><rt>읽기</rt></ruby>の文`,
      korean: `${korean} 예문`,
    },
  ],
});

const load = (...words: Word[]) => async () => ({ default: words });

const language: LanguageConfig = {
  title: "시험 단어장",
  lang: "ja-JP",
  preferredVoice: "",
  startLevel: "N5",
  levels: [
    { id: "N4", tone: "teal", load: load(word("駅", "역")) },
    {
      id: "N5",
      tone: "green",
      load: load(word("山", "산"), word("川", "강"), word("空", "하늘")),
    },
  ],
};

// 화면 전환만 흉내 낸다. 실제 라우팅은 각 앱의 src/app이 맡는다
const router = vi.hoisted(() => ({
  path: "/",
  listeners: new Set<() => void>(),
  push(path: string) {
    router.path = path;
    router.listeners.forEach((listener) => listener());
  },
}));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("next/link", () => ({
  default: ({ href, ...props }: ComponentProps<"a">) => (
    <a
      {...props}
      href={href}
      onClick={(event) => {
        event.preventDefault();
        router.push(href!);
      }}
    />
  ),
}));

const path = () => router.path;

const App = () => {
  const current = useSyncExternalStore(
    (listener) => {
      router.listeners.add(listener);
      return () => router.listeners.delete(listener);
    },
    () => router.path
  );
  const levelId = current.match(/^\/words\/(.+)$/)?.[1];
  return levelId ? <StudyPage levelId={levelId} /> : <HomePage />;
};

const renderAt = async (initialPath: string) => {
  router.path = initialPath;
  const value = createLanguageValue(language, await summarizeLevels(language));
  render(
    <AppProvider value={value}>
      <App />
    </AppProvider>
  );
  await waitFor(() => expect(screen.queryByRole("status")).toBeNull());
  return { user: userEvent.setup() };
};

const save = (level: string, memoryList: number[], curIndex: number) =>
  localStorage.setItem(level, JSON.stringify({ memoryList, curIndex }));
const saved = (level: string) => JSON.parse(localStorage.getItem(level)!);
const card = () => screen.getByRole("button", { pressed: false });

beforeEach(() => localStorage.clear());

describe("학습 화면", () => {
  it("목록에서 고른 바로 그 단어가 열린다", async () => {
    const { user } = await renderAt("/words/N5");
    for (const text of ["空", "山"]) {
      await user.click(screen.getByRole("button", { name: "단어 목록" }));
      const list = screen.getByRole("list", { name: "N5 단어 목록" });
      await user.click(within(list).getByText(text));
      expect(card()).toHaveTextContent(text);
    }
  });

  it("마지막 단어에서 다음으로 가면 첫 단어로 돌아온다", async () => {
    save("N5", [], 3);
    const { user } = await renderAt("/words/N5");
    await user.click(screen.getByRole("button", { name: "다음 단어" }));
    expect(card()).toHaveTextContent("山");
  });

  it("예전 버그로 0이 저장된 급수도 진도를 지닌 채 열린다", async () => {
    save("N5", [2], 0);
    await renderAt("/words/N5");
    expect(card()).toHaveTextContent("山");
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "1");
  });

  it("키보드만으로 뒤집고 외우고 이동한다", async () => {
    const { user } = await renderAt("/words/N5");
    await user.keyboard(" ");
    expect(screen.getByRole("button", { pressed: true })).toHaveTextContent("산");
    await user.keyboard("2");
    expect(card()).toHaveTextContent("川");
    await user.keyboard("1");
    expect(card()).toHaveTextContent("空");
    await user.keyboard("{ArrowLeft}");
    expect(card()).toHaveTextContent("川");
    expect(saved("N5")).toEqual({ memoryList: [1], curIndex: 2 });
  });

  it("버튼을 마우스로 누른 뒤에도 Space는 카드를 뒤집는다", async () => {
    const { user } = await renderAt("/words/N5");
    await user.click(screen.getByRole("button", { name: "암기 완료" }));
    await user.keyboard(" ");
    expect(screen.getByRole("button", { pressed: true })).toHaveTextContent("강");
    expect(saved("N5").memoryList).toEqual([1]);
  });

  it("마지막 단어까지 외우면 홈으로 안내한다", async () => {
    const { user } = await renderAt("/words/N4");
    await user.click(screen.getByRole("button", { name: "암기 완료" }));
    expect(saved("N4").memoryList).toEqual([1]);
    await user.click(screen.getByRole("button", { name: "홈으로" }));
    expect(path()).toBe("/");
  });

  it("없는 급수로 들어오면 홈으로 가는 안내를 보여 준다", async () => {
    const { user } = await renderAt("/words/N9");
    await user.click(screen.getByRole("link"));
    expect(path()).toBe("/");
  });

  it("예문을 누르면 그 예문의 해석과 후리가나만 열린다", async () => {
    const { user } = await renderAt("/words/N5");
    expect(screen.queryByText("산 예문")).not.toBeInTheDocument();
    expect(screen.queryByText("읽기")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { expanded: false, name: /文/ }));
    expect(screen.getByText("산 예문")).toBeInTheDocument();
    expect(screen.getByText("읽기")).toBeInTheDocument();
  });

  it("음성 버튼을 연달아 눌러도 한 번만 읽는다", async () => {
    const speak = vi.fn();
    Object.assign(window, {
      speechSynthesis: { speak, getVoices: () => [{ name: "x" }] },
      SpeechSynthesisUtterance: class {},
    });
    const { user } = await renderAt("/words/N5");
    await user.dblClick(screen.getByRole("button", { name: "예문 1 듣기" }));
    expect(speak).toHaveBeenCalledTimes(1);
  });
});

describe("메인 화면", () => {
  it("처음에는 쉬운 급수를, 다음부터는 마지막으로 본 급수를 권한다", async () => {
    const { user } = await renderAt("/");
    await user.click(screen.getByRole("link", { name: /N5 시작하기/ }));
    await screen.findByRole("button", { pressed: false });
    await user.click(screen.getByRole("button", { name: "다음 단어" }));
    await user.click(screen.getByRole("link", { name: "홈" }));
    expect(
      screen.getByRole("link", { name: /川.*N5 이어서 외우기/ })
    ).toBeInTheDocument();
    await user.click(screen.getByRole("link", { name: /N4.*0 \/ 1/ }));
    expect(path()).toBe("/words/N4");
  });

  it("단어 표기를 저장하기 전 버전에서 왔으면 급수를 대신 보여 준다", async () => {
    save("N5", [1], 2);
    await renderAt("/");
    expect(
      screen.getByRole("link", { name: /N5.*N5 이어서 외우기/ })
    ).toBeInTheDocument();
  });

  it("초기화는 확인한 뒤에만 그 급수의 진도를 지운다", async () => {
    save("N5", [1, 2], 3);
    const { user } = await renderAt("/");
    await user.click(screen.getByRole("button", { name: "설정" }));
    await user.click(screen.getByRole("button", { name: "N5 초기화" }));
    await user.click(screen.getByRole("button", { name: "취소" }));
    expect(saved("N5").memoryList).toEqual([1, 2]);
    await user.click(screen.getByRole("button", { name: "N5 초기화" }));
    await user.click(screen.getByRole("button", { name: "초기화" }));
    expect(saved("N5")).toEqual({ memoryList: [], curIndex: 1 });
  });
});
