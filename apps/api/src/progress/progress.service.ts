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
    return { words, positions: await this.loadPositions(userId, language) };
  }

  /** 오래된 것부터 준다. 마지막이 가장 최근에 본 급수다 */
  private async loadPositions(userId: string, language: string) {
    const [rows] = await this.db.pool.query<RowDataPacket[]>(
      `SELECT level, word_id AS id FROM level_position
       WHERE user_id = ? AND language = ? ORDER BY changed_at`,
      [userId, language]
    );
    return rows;
  }

  /** 이전 화면은 받은 단어만 고치므로, 외우지 않은 것으로 바꾼 단어도 함께 준다 */
  async loadForOldClient(userId: string, language: string) {
    const [rows] = await this.db.pool.query<RowDataPacket[]>(
      `SELECT level, word_id AS id, memorized FROM word_progress
       WHERE user_id = ? AND language = ?`,
      [userId, language]
    );
    return {
      version: 0,
      words: rows.map(({ level, id, memorized }) => ({
        level,
        id,
        memorized: memorized === 1,
      })),
      positions: await this.loadPositions(userId, language),
    };
  }

  /**
   * 기기에서 바뀐 것을 저장한다. 늦게 도착해도 나중에 바꾼 쪽을 따른다.
   * 같은 것을 다시 보내도 결과가 같아서, 중간에 실패하면 기기가 전부 다시 보내면 된다.
   */
  async save(userId: string, { language, words, positions }: SaveRequest) {
    const now = Date.now();
    const changedAt = (age: number) => Math.max(0, now - age);

    // 앞의 대입이 뒤의 조건에 보이므로 changed_at을 마지막에 바꾼다
    if (words.length > 0) {
      await this.db.pool.query(
        `INSERT INTO word_progress (user_id, language, level, word_id, memorized, changed_at)
         VALUES ? AS new
         ON DUPLICATE KEY UPDATE
           memorized = IF(new.changed_at > word_progress.changed_at, new.memorized, word_progress.memorized),
           updated_at = IF(new.changed_at > word_progress.changed_at, ?, word_progress.updated_at),
           changed_at = GREATEST(new.changed_at, word_progress.changed_at)`,
        [words.map((w) => [userId, language, w.level, w.id, w.memorized, changedAt(w.age)]), now]
      );
    }
    if (positions.length > 0) {
      await this.db.pool.query(
        `INSERT INTO level_position (user_id, language, level, word_id, changed_at)
         VALUES ? AS new
         ON DUPLICATE KEY UPDATE
           word_id = IF(new.changed_at > level_position.changed_at, new.word_id, level_position.word_id),
           updated_at = IF(new.changed_at > level_position.changed_at, ?, level_position.updated_at),
           changed_at = GREATEST(new.changed_at, level_position.changed_at)`,
        [positions.map((p) => [userId, language, p.level, p.id, changedAt(p.age)]), now]
      );
    }
  }
}
