import { Injectable } from "@nestjs/common";
import type { RowDataPacket } from "mysql2";
import { Database } from "../database.js";
import type { SaveRequest } from "./progress.schema.js";

@Injectable()
export class ProgressService {
  constructor(private readonly db: Database) {}

  /** 급수마다 외운 단어와, 급수마다 보던 단어 */
  async load(userId: string, language: string) {
    const [rows] = await this.db.pool.query<RowDataPacket[]>(
      `SELECT level, word_id AS id FROM word_progress
       WHERE user_id = ? AND language = ? AND memorized`,
      [userId, language]
    );
    const words: Record<string, number[]> = {};
    for (const { level, id } of rows) (words[level] ??= []).push(id);

    const [positions] = await this.db.pool.query<RowDataPacket[]>(
      `SELECT level, word_id AS id FROM level_position
       WHERE user_id = ? AND language = ? ORDER BY changed_at`,
      [userId, language]
    );
    // 위치는 오래된 것부터 준다. 마지막이 가장 최근에 본 급수다
    return { words, positions };
  }

  /**
   * 기기에서 바뀐 것을 저장한다. 단어는 나중에 도착한 쪽을, 보던 위치는 나중에 본 쪽을 따른다.
   * 같은 것을 다시 보내도 결과가 같아서, 중간에 실패하면 기기가 전부 다시 보내면 된다.
   */
  async save(userId: string, { language, words, positions }: SaveRequest) {
    if (words.length > 0) {
      await this.db.pool.query(
        `INSERT INTO word_progress (user_id, language, level, word_id, memorized)
         VALUES ? AS new
         ON DUPLICATE KEY UPDATE memorized = new.memorized`,
        [words.map((w) => [userId, language, w.level, w.id, w.memorized])]
      );
    }
    if (positions.length > 0) {
      const now = Date.now();
      // 앞의 대입이 뒤의 조건에 보이므로 changed_at을 마지막에 바꾼다
      await this.db.pool.query(
        `INSERT INTO level_position (user_id, language, level, word_id, changed_at)
         VALUES ? AS new
         ON DUPLICATE KEY UPDATE
           word_id = IF(new.changed_at > level_position.changed_at, new.word_id, level_position.word_id),
           changed_at = GREATEST(new.changed_at, level_position.changed_at)`,
        [
          positions.map((p) => [
            userId,
            language,
            p.level,
            p.id,
            new Date(Math.max(0, now - p.age)),
          ]),
        ]
      );
    }
  }
}
