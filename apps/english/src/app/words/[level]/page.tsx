import type { Metadata } from "next";
import { StudyPage } from "shared";
import { language } from "../../../language";

interface Props {
  params: Promise<{ level: string }>;
}

// 정해진 급수만 미리 만들고, 나머지 주소는 404로 보낸다
export const dynamicParams = false;
export const generateStaticParams = () =>
  language.levels.map(({ id }) => ({ level: id }));

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => ({
  title: `${(await params).level} | ${language.title}`,
});

export default async function Page({ params }: Props) {
  return <StudyPage levelId={(await params).level} />;
}
