import "@fontsource/klee-one/600.css";
import "@fontsource-variable/noto-sans-jp/index.css";
import "./fonts.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { createMetadata, RootDocument, summarizeLevels } from "shared/document";
import { language } from "../language";
import { Providers } from "./providers";

export const metadata: Metadata = {
  ...createMetadata(language),
  // 공유 이미지는 전체 주소여야 해서, 기준이 되는 주소를 정한다
  metadataBase: new URL("https://japanese-word.magnolia0840.com"),
  // 아이콘과 공유 이미지는 이 폴더의 파일을 Next.js가 찾아 넣는다
  icons: undefined,
  openGraph: { siteName: language.title, locale: "ko_KR", type: "website" },
};
export { viewport } from "shared/document";

export default async function Layout({ children }: { children: ReactNode }) {
  return (
    <RootDocument>
      <Providers levels={await summarizeLevels(language)}>{children}</Providers>
    </RootDocument>
  );
}
