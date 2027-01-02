import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AppProvider } from "../AppProvider";
import { Sentences, Settings } from "../components";
import { createLanguageValue } from "../context/LanguageContext";
import type { LanguageConfig, Sentence } from "../types";
import { getVoiceKey } from "../utils";

const sentence = (original: string): Sentence => ({ original, korean: "해석" });
const sentences = [sentence("一つ目の文"), sentence("二つ目の文")];

const option = (id: string, name: string) => ({
  id,
  name,
  image: `/voices/${id}.webp`,
  credit: `VOICEVOX:${name}`,
});
const voices = {
  baseUrl: "https://voice.test",
  sample: "見本の文",
  options: [option("metan", "めたん"), option("ritsu", "リツ")],
};
const urlOf = (id: string, original: string) =>
  `https://voice.test/${id}/${getVoiceKey(original)}.mp3`;

// GitHub Actions에서 실제로 만든 파일 이름
const PINNED = [
  [
    "2abckxyls9d",
    "<ruby><rb>映画</rb><rt>えいが</rt></ruby><ruby><rb>館</rb><rt>かん</rt></ruby>[<ruby><rb>交番</rb><rt>こうばん</rt></ruby>]の<ruby><rb>前</rb><rt>まえ</rt></ruby>を<ruby><rb>通</rb><rt>とお</rt></ruby>りすがる",
  ],
  [
    "22dcixx0bht",
    "午後12<ruby><rb>時半</rb><rt>ごごじゅうにじはん</rt></ruby>です。　",
  ],
  [
    "1083zvhg6ia",
    "<ruby><rb>失点</rb><rt>しってん</rt></ruby>は<ruby><rb>八</rb><rt>はっ</rt></ruby><ruby><rb>回</rb><rt>かい</rt></ruby>に<ruby><rb>許</rb><rt>ゆる</rt></ruby>したソロ・ホーマーだけ",
  ],
];

const renderApp = (config: Partial<LanguageConfig> = { voices }) => {
  const value = createLanguageValue(
    {
      title: "시험",
      lang: "ja-JP",
      preferredVoice: "",
      startLevel: "N5",
      levels: [],
      ...config,
    },
    []
  );
  const view = render(
    <AppProvider value={value}>
      <Settings />
      <Sentences sentences={sentences} />
    </AppProvider>
  );
  return { user: userEvent.setup(), ...view };
};

const listen = (n: number) =>
  screen.getByRole("button", { name: `예문 ${n} 듣기` });

const played: HTMLAudioElement[] = [];
const play = vi.fn<() => Promise<void>>();
const speak = vi.fn<(utterance: { text: string; rate: number }) => void>();

beforeEach(() => {
  localStorage.clear();
  played.length = 0;
  play.mockReset().mockResolvedValue();
  speak.mockReset();
  vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(function (
    this: HTMLMediaElement
  ) {
    played.push(this as HTMLAudioElement);
    return play();
  });
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(function (
    this: HTMLMediaElement
  ) {
    fireEvent.pause(this);
  });
  Object.assign(window, {
    speechSynthesis: { speak, getVoices: () => [{ name: "x" }] },
    SpeechSynthesisUtterance: class {
      constructor(public text: string) {}
    },
  });
});

describe("예문 음성", () => {
  // 이름이 바뀌면 이미 올려 둔 음성을 하나도 찾지 못한다
  it("음성 파일 이름이 바뀌지 않는다", () => {
    expect(PINNED.map(([, original]) => getVoiceKey(original))).toEqual(
      PINNED.map(([key]) => key)
    );
  });

  it("처음에는 첫 번째 목소리로 읽고, 끝날 때까지 다시 누를 수 없다", async () => {
    const { user } = renderApp();
    await user.dblClick(listen(1));
    expect(played.map(({ src }) => src)).toEqual([urlOf("metan", "一つ目の文")]);
    expect(listen(2)).toBeDisabled();

    await act(async () => void fireEvent.ended(played[0]));
    expect(listen(2)).toBeEnabled();
    expect(speak).not.toHaveBeenCalled();
  });

  it("음성을 받지 못하면 브라우저 음성으로 읽는다", async () => {
    play.mockRejectedValue(new DOMException("", "NotSupportedError"));
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { user } = renderApp();
    await user.click(listen(1));
    expect(speak.mock.calls[0][0]).toMatchObject({ text: "一つ目の文" });
  });

  it("소리가 오래 나지 않으면 기다리지 않고 브라우저 음성으로 읽는다", async () => {
    vi.useFakeTimers();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    play.mockReturnValue(new Promise(() => {}));
    try {
      renderApp();
      fireEvent.click(listen(1));
      await act(() => vi.advanceTimersByTimeAsync(3900));
      expect(speak).not.toHaveBeenCalled();
      await act(() => vi.advanceTimersByTimeAsync(200));
      expect(speak).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("단어를 넘기면 읽던 예문을 멈추고 브라우저 음성으로 넘어가지 않는다", async () => {
    play.mockRejectedValue(new DOMException("", "AbortError"));
    const { user, unmount } = renderApp();
    await user.click(listen(1));
    unmount();
    expect(HTMLMediaElement.prototype.pause).toHaveBeenCalled();
    expect(speak).not.toHaveBeenCalled();
  });

  it("고른 목소리와 속도로 읽는다", async () => {
    const { user } = renderApp();
    await user.click(screen.getByRole("button", { name: "설정" }));
    expect(screen.getByRole("radio", { name: "めたん" })).toBeChecked();
    await user.click(screen.getByRole("radio", { name: "リツ" }));
    await user.click(screen.getByRole("radio", { name: "0.8배" }));
    expect(
      screen.getByText("음성: VOICEVOX:めたん, VOICEVOX:リツ")
    ).toBeInTheDocument();
    await user.keyboard("{Escape}");

    await user.click(listen(2));
    expect(played.at(-1)!.src).toBe(urlOf("ritsu", "二つ目の文"));
    expect(played.at(-1)!.playbackRate).toBe(0.8);
  });

  it("미리 듣기는 고르지 않은 목소리도 들려주고, 실패하면 알린다", async () => {
    const { user } = renderApp();
    await user.click(screen.getByRole("button", { name: "설정" }));
    await user.click(screen.getByRole("button", { name: "リツ 미리 듣기" }));
    expect(played.at(-1)!.src).toBe(urlOf("ritsu", "見本の文"));
    expect(screen.getByRole("radio", { name: "めたん" })).toBeChecked();

    play.mockRejectedValue(new DOMException("", "NotSupportedError"));
    await user.click(screen.getByRole("button", { name: "めたん 미리 듣기" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "재생하지 못했어요"
    );
  });

  it("기기 기본 음성을 고르면 음성 파일을 쓰지 않는다", async () => {
    localStorage.setItem("voice", "browser");
    const { user } = renderApp();
    await user.click(listen(1));
    expect(played).toEqual([]);
    expect(speak).toHaveBeenCalledTimes(1);
  });

  it("음성이 없는 앱에는 목소리 설정이 없고 브라우저 음성으로 읽는다", async () => {
    localStorage.setItem("voiceRate", "0.8");
    const { user } = renderApp({});
    await user.click(listen(1));
    expect(speak.mock.calls[0][0].rate).toBe(1);
    await user.click(screen.getByRole("button", { name: "설정" }));
    expect(screen.queryByText("예문 음성")).not.toBeInTheDocument();
  });
});
