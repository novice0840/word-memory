import { language } from "../../../language";
import { fetchWords } from "../../../words";

// 단어를 Vercel에 저장해 두고 전달한다. API가 느리거나 꺼져 있어도 저장해 둔 것을 준다.
// DB에서 고친 단어는 하루 안에 바뀐다. 바로 바꾸려면 다시 배포한다
export const dynamic = "force-static";
export const revalidate = 86400;
export const dynamicParams = false;
export const generateStaticParams = () =>
  language.levels.map(({ id }) => ({ level: id }));

export const GET = async (
  _request: Request,
  { params }: { params: Promise<{ level: string }> }
) =>
  new Response(await fetchWords((await params).level), {
    headers: { "Content-Type": "application/json" },
  });
