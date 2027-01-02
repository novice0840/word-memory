import { Injectable } from "@nestjs/common";
import { and, asc, eq, sql, type Column } from "drizzle-orm";
import { Database } from "../database.js";
import { levelPosition, toKst, wordProgress } from "../schema.js";
import type { SaveRequest } from "./progress.schema.js";

/** 이미 있는 행과 부딪쳤을 때, 넣으려던 값 */
const inserted = (column: Column) => sql`VALUES(${column})`;

@Injectable()
export class ProgressService {
  constructor(private readonly db: Database) {}

  /** 급수마다 외운 단어와, 급수마다 보던 단어 */
  async load(userId: string, language: string) {
    const rows = await this.db.orm
      .select({ level: wordProgress.level, id: wordProgress.wordId })
      .from(wordProgress)
      .where(
        and(
          eq(wordProgress.userId, userId),
          eq(wordProgress.language, language),
          eq(wordProgress.memorized, true)
        )
      );
    const words: Record<string, number[]> = {};
    for (const { level, id } of rows) (words[level] ??= []).push(id);

    const positions = await this.db.orm
      .select({ level: levelPosition.level, id: levelPosition.wordId })
      .from(levelPosition)
      .where(and(eq(levelPosition.userId, userId), eq(levelPosition.language, language)))
      .orderBy(asc(levelPosition.changedAt));
    // 위치는 오래된 것부터 준다. 마지막이 가장 최근에 본 급수다
    return { words, positions };
  }

  /**
   * 기기에서 바뀐 것을 저장한다. 단어는 나중에 도착한 쪽을, 보던 위치는 나중에 본 쪽을 따른다.
   * 같은 것을 다시 보내도 결과가 같아서, 중간에 실패하면 기기가 전부 다시 보내면 된다.
   */
  async save(userId: string, { language, words, positions }: SaveRequest) {
    if (words.length > 0) {
      await this.db.orm
        .insert(wordProgress)
        .values(
          words.map(({ level, id, memorized }) => ({
            userId,
            language,
            level,
            wordId: id,
            memorized,
          }))
        )
        .onDuplicateKeyUpdate({ set: { memorized: inserted(wordProgress.memorized) } });
    }
    if (positions.length > 0) {
      const now = Date.now();
      const { wordId, changedAt } = levelPosition;
      await this.db.orm
        .insert(levelPosition)
        .values(
          positions.map(({ level, id, age }) => ({
            userId,
            language,
            level,
            wordId: id,
            changedAt: toKst(Math.max(0, now - age)),
          }))
        )
        .onDuplicateKeyUpdate({
          // 앞의 대입이 뒤의 조건에 보이므로 changedAt을 마지막에 둔다. 스키마에 적은 순서대로 대입된다
          set: {
            wordId: sql`IF(${inserted(changedAt)} > ${changedAt}, ${inserted(wordId)}, ${wordId})`,
            changedAt: sql`GREATEST(${inserted(changedAt)}, ${changedAt})`,
          },
        });
    }
  }
}
