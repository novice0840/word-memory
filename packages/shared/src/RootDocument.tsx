import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./styles.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import type { LanguageConfig, LevelSummary } from "./types";
import { getWordText } from "./utils/word";

export { getWordText };

// 앱 코드를 받기 전에 밝기를 정해 첫 화면이 번쩍이지 않게 한다 (utils/theme.ts와 같은 판단)
const themeScript = `(() => {
  const theme = localStorage.getItem("theme");
  const dark = theme === "dark" ||
    (theme !== "light" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
})();`;

export const createMetadata = ({ title }: LanguageConfig): Metadata => ({
  title,
  description: `${title}. 급수별 단어를 카드로 넘기며 외워요.`,
  icons: "/icons/favicon.svg",
  manifest: "/manifest.json",
});

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f0f4f9" },
    { media: "(prefers-color-scheme: dark)", color: "#121721" },
  ],
};

/** 단어 데이터는 크기 때문에, 첫 화면에 필요한 것만 빌드할 때 뽑아 둔다 */
export const summarizeLevels = ({ levels }: LanguageConfig) =>
  Promise.all(
    levels.map(async ({ id, tone, load }): Promise<LevelSummary> => {
      const { default: words } = await load();
      return { id, tone, total: words.length, firstWord: getWordText(words[0]) };
    })
  );

export const RootDocument = ({ children }: { children: ReactNode }) => (
  // themeScript가 html의 class를 바꾸므로 서버 HTML과 달라도 된다
  <html lang="ko" suppressHydrationWarning>
    <body>
      <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      {children}
    </body>
  </html>
);
