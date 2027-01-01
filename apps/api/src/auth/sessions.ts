import { createHash, randomBytes, randomUUID } from "node:crypto";
import { Injectable } from "@nestjs/common";
import type { RowDataPacket } from "mysql2";
import { Database } from "../database.js";

export const SESSION_AGE = 180 * 24 * 60 * 60 * 1000;

// 토큰은 해시로만 저장해, DB가 유출돼도 그 값으로 로그인할 수 없게 한다
const hash = (token: string) => createHash("sha256").update(token).digest();

@Injectable()
export class Sessions {
  constructor(private readonly db: Database) {}

  /** 처음 온 계정이면 회원을 만들고, 새 세션의 토큰을 돌려준다 */
  async create(googleSub: string) {
    const now = Date.now();
    await this.db.pool.query(
      `INSERT INTO users (id, google_sub, created_at) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE id = id`,
      [randomUUID(), googleSub, now]
    );
    await this.db.pool.query("DELETE FROM sessions WHERE expires_at < ?", [now]);

    const token = randomBytes(32).toString("base64url");
    await this.db.pool.query(
      `INSERT INTO sessions (id_hash, user_id, expires_at)
       SELECT ?, id, ? FROM users WHERE google_sub = ?`,
      [hash(token), now + SESSION_AGE, googleSub]
    );
    return token;
  }

  async findUserId(token: string | undefined): Promise<string | null> {
    if (!token) return null;
    const [rows] = await this.db.pool.query<RowDataPacket[]>(
      "SELECT user_id FROM sessions WHERE id_hash = ? AND expires_at > ?",
      [hash(token), Date.now()]
    );
    return rows[0]?.user_id ?? null;
  }

  async delete(token: string | undefined) {
    if (!token) return;
    await this.db.pool.query("DELETE FROM sessions WHERE id_hash = ?", [hash(token)]);
  }

  /** 세션과 진도는 외래 키를 따라 함께 지워진다 */
  async deleteUser(userId: string) {
    await this.db.pool.query("DELETE FROM users WHERE id = ?", [userId]);
  }
}
