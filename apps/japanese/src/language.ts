import type { LanguageConfig, Word } from "shared/types";

// 음성을 올려 둔 주소. 없으면 목소리를 고르는 화면 없이 브라우저 음성으로 읽는다
const VOICE_URL = process.env.NEXT_PUBLIC_VOICE_URL;

const SAMPLE =
  "ファンの<ruby><rb>皆様</rb><rt>みなさま</rt></ruby>、<ruby><rb>大変</rb><rt>たいへん</rt></ruby>お<ruby><rb>待</rb><rt>ま</rt></ruby>たせしました";

// 음성은 출처를 적어야 쓸 수 있다. 그림은 波音リツ 외에는 비상업으로만 쓸 수 있어서,
// 앱에 광고나 유료 기능을 넣기 전에 각 캐릭터의 약관을 다시 봐야 한다 (#34)
const voice = (id: string, name: string) => ({
  id,
  name,
  image: `/voices/${id}.webp`,
  credit: `VOICEVOX:${name}`,
});

/** 브라우저에서 급수의 단어를 받는다 (app/data) */
const loadWords = async (level: string): Promise<{ default: Word[] }> => {
  const response = await fetch(`/data/${level}`);
  if (!response.ok) throw new Error(`단어를 받지 못했습니다: ${response.status}`);
  return { default: await response.json() };
};

export const language: LanguageConfig = {
  language: "japanese",
  moved: {
    from: "https://japanese-word-memory.vercel.app",
    to: "https://japanese-word.magnolia0840.com",
  },
  title: "일본어 단어장",
  lang: "ja-JP",
  preferredVoice: "Microsoft Haruka - Japanese (Japan)",
  voices: VOICE_URL
    ? {
        baseUrl: VOICE_URL,
        sample: SAMPLE,
        options: [
          voice("shikoku-metan", "四国めたん"),
          voice("namine-ritsu", "波音リツ"),
          voice("tohoku-itako", "東北イタコ"),
          voice("yogatari-tobari", "夜語トバリ"),
        ],
      }
    : undefined,
  startLevel: "N5",
  levels: [
    {
      id: "N1",
      tone: "red",
      load: () => loadWords("N1"),
    },
    {
      id: "N2",
      tone: "purple",
      load: () => loadWords("N2"),
    },
    {
      id: "N3",
      tone: "blue",
      load: () => loadWords("N3"),
    },
    {
      id: "N4",
      tone: "teal",
      load: () => loadWords("N4"),
    },
    {
      id: "N5",
      tone: "green",
      load: () => loadWords("N5"),
    },
  ],
};
