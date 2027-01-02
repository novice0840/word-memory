import { z } from "zod";

// 아무 급수나 받으면 한 회원이 끝없이 저장할 수 있다. 언어를 더 지원할 때 여기에 추가한다.
const LEVELS: Record<string, string[]> = {
  japanese: ["N1", "N2", "N3", "N4", "N5"],
};

const word = { level: z.string(), id: z.int().min(1).max(10_000) };

const language = z.enum(Object.keys(LEVELS));

export const loadSchema = z.object({ language });

export const saveSchema = z
  .object({
    language,
    words: z.array(z.object({ ...word, memorized: z.boolean() })).max(15_000),
    positions: z
      .array(
        z.object({
          ...word,
          /** 본 뒤로 지난 시간(밀리초). 시각을 그대로 받으면 시계가 틀린 기기가 늘 이기거나 늘 진다 */
          age: z.int().min(0),
        })
      )
      .max(10),
  })
  .refine(({ language, words, positions }) =>
    [...words, ...positions].every(({ level }) => LEVELS[language].includes(level))
  );

export type SaveRequest = z.infer<typeof saveSchema>;
