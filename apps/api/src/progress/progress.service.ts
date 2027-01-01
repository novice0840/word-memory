import { Injectable, UnauthorizedException } from "@nestjs/common";
import type { RowDataPacket } from "mysql2";
import { Database } from "../database.js";
import type { SyncRequest } from "./progress.schema.js";

@Injectable()
export class ProgressService {
  constructor(private readonly db: Database) {}

  /** 기기에서 바뀐 것을 저장하고, 그 기기가 아직 모르는 변경을 돌려준다 */
  sync(userId: string, { language, since, words, positions }: SyncRequest) {
    return this.db.transaction(async (connection) => {
      // 같은 회원의 요청을 차례로 처리해, 버전이 겹치거나 건너뛰지 않게 한다
      const [[user]] = await connection.query<RowDataPacket[]>(
        "SELECT version FROM users WHERE id = ? FOR UPDATE",
        [userId]
      );
      if (!user) throw new UnauthorizedException();

      const now = Date.now();
      const changedAt = (age: number) => Math.max(0, now - age);
      let version: number = user.version;

      if (words.length > 0 || positions.length > 0) {
        version += 1;
        await connection.query("UPDATE users SET version = ? WHERE id = ?", [version, userId]);
      }
      // 나중에 바꾼 쪽을 따른다. 앞의 대입이 뒤의 조건에 보이므로 changed_at을 마지막에 바꾼다
      if (words.length > 0) {
        await connection.query(
          `INSERT INTO word_progress
             (user_id, language, level, word_id, memorized, changed_at, version)
           VALUES ? AS new
           ON DUPLICATE KEY UPDATE
             memorized = IF(new.changed_at > word_progress.changed_at, new.memorized, word_progress.memorized),
             version = IF(new.changed_at > word_progress.changed_at, new.version, word_progress.version),
             changed_at = GREATEST(new.changed_at, word_progress.changed_at)`,
          [words.map((w) => [userId, language, w.level, w.id, w.memorized, changedAt(w.age), version])]
        );
      }
      if (positions.length > 0) {
        await connection.query(
          `INSERT INTO level_position
             (user_id, language, level, word_id, changed_at, version)
           VALUES ? AS new
           ON DUPLICATE KEY UPDATE
             word_id = IF(new.changed_at > level_position.changed_at, new.word_id, level_position.word_id),
             version = IF(new.changed_at > level_position.changed_at, new.version, level_position.version),
             changed_at = GREATEST(new.changed_at, level_position.changed_at)`,
          [positions.map((p) => [userId, language, p.level, p.id, changedAt(p.age), version])]
        );
      }

      // 백업에서 되돌린 DB는 기기보다 버전이 낮을 수 있다. 그때는 처음부터 다시 준다
      const from = since > user.version ? 0 : since;
      const [changedWords] = await connection.query<RowDataPacket[]>(
        `SELECT level, word_id AS id, memorized FROM word_progress
         WHERE user_id = ? AND language = ? AND version > ?`,
        [userId, language, from]
      );
      const [changedPositions] = await connection.query<RowDataPacket[]>(
        `SELECT level, word_id AS id FROM level_position
         WHERE user_id = ? AND language = ? AND version > ? ORDER BY changed_at`,
        [userId, language, from]
      );
      return {
        version,
        words: changedWords.map(({ level, id, memorized }) => ({
          level,
          id,
          memorized: memorized === 1,
        })),
        /** 오래된 것부터 준다. 마지막이 가장 최근에 본 급수다 */
        positions: changedPositions,
      };
    });
  }
}
