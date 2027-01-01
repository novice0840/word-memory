import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "개인정보 처리방침 | 일본어 단어장" };

const SECTIONS = [
  {
    title: "저장하는 정보",
    body: [
      "로그인하지 않으면 아무 정보도 서버로 보내지 않아요. 진도는 쓰고 있는 기기에만 남아요.",
      "Google로 로그인하면 Google 계정의 고유 번호, 외운 단어와 보던 위치, 그리고 그것이 바뀐 시각을 저장해요. 이메일과 이름은 받지 않아요.",
    ],
  },
  {
    title: "쓰는 곳",
    body: ["여러 기기에서 같은 진도로 이어서 외우게 하는 데만 써요. 광고나 분석에 쓰지 않아요."],
  },
  {
    title: "쿠키",
    body: [
      "로그인을 유지하는 쿠키 하나를 최대 180일 동안 써요. 로그인하는 동안에는 요청을 확인하는 쿠키를 10분까지 써요.",
    ],
  },
  {
    title: "보관하는 곳과 기간",
    body: [
      "서버와 데이터베이스는 클라우드 서비스인 Railway에 있고, 웹 화면은 Vercel이 제공해요. 두 서비스는 접속 IP 같은 기록을 각자의 방침에 따라 남길 수 있어요.",
      "진도는 탈퇴할 때까지 보관해요. 설정에서 회원 탈퇴를 누르면 바로 지워져요.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-10 leading-relaxed">
      <Link href="/" className="text-muted-foreground underline underline-offset-4">
        일본어 단어장
      </Link>
      <h1 className="mb-8 mt-4 text-2xl font-extrabold tracking-tight">개인정보 처리방침</h1>
      {SECTIONS.map(({ title, body }) => (
        <section key={title} className="mb-8">
          <h2 className="mb-2 text-lg font-bold">{title}</h2>
          {body.map((text) => (
            <p key={text} className="mb-2">
              {text}
            </p>
          ))}
        </section>
      ))}
      <section className="mb-8">
        <h2 className="mb-2 text-lg font-bold">문의</h2>
        <p>
          <a
            href="https://github.com/novice0840/word-memory/issues"
            className="underline underline-offset-4"
          >
            GitHub 이슈
          </a>
          에 남겨 주세요.
        </p>
      </section>
      <p className="text-sm text-muted-foreground">2027년 1월 1일부터 적용해요.</p>
    </main>
  );
}
