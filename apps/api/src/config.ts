import { z } from "zod";

const schema = z.object({
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.url(),
  /** 이 서버의 주소. Google 리디렉션 주소를 만드는 데 쓴다 */
  API_URL: z.url(),
  /** 로그인과 저장을 허용할 앱 주소. 쉼표로 나눈다 */
  WEB_ORIGINS: z
    .string()
    .min(1)
    .transform((value) => value.split(",").map((url) => new URL(url.trim()).origin)),
  GOOGLE_CLIENT_ID: z.string().min(1),
  GOOGLE_CLIENT_SECRET: z.string().min(1),
});

export type Env = z.infer<typeof schema>;

/** 빠진 값이 있으면 요청을 받다가 실패하지 않고 시작할 때 멈춘다 */
export const loadConfig = (env: NodeJS.ProcessEnv = process.env): Env =>
  schema.parse(env);

// 인터페이스는 실행할 때 사라져서 Nest가 구분할 수 없으므로 주입용 이름을 따로 둔다
export const CONFIG = Symbol("CONFIG");
