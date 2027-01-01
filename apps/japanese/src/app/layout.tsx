import "@fontsource/klee-one/600.css";
import "@fontsource-variable/noto-sans-jp/index.css";
import "./fonts.css";
import type { ReactNode } from "react";
import { createMetadata, RootDocument, summarizeLevels } from "shared/document";
import { language } from "../language";
import { Providers } from "./providers";

export const metadata = createMetadata(language);
export { viewport } from "shared/document";

export default async function Layout({ children }: { children: ReactNode }) {
  return (
    <RootDocument>
      <Providers levels={await summarizeLevels(language)}>{children}</Providers>
    </RootDocument>
  );
}
