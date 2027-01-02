import { createHash, randomBytes, randomUUID } from "node:crypto";
import { Injectable } from "@nestjs/common";
import { and, eq, gt, lt, sql } from "drizzle-orm";
import { Database } from "../database.js";
import { sessions, toKst, users } from "../schema.js";

export const SESSION_AGE = 180 * 24 * 60 * 60 * 1000;

const NOW = sql`NOW(3)`;
const hash = (token: string) => createHash("sha256").update(token).digest();

@Injectable()
export class Sessions {
  constructor(private readonly db: Database) {}

  /** 처음 온 계정이면 회원을 만들고, 새 세션의 토큰을 돌려준다 */
  async create(googleSub: string) {
    await this.db.orm
      .insert(users)
      .values({ id: randomUUID(), googleSub })
      .onDuplicateKeyUpdate({ set: { id: sql`${users.id}` } });
    const [user] = await this.db.orm
      .select({ id: users.id })
      .from(users)
      .where(eq(users.googleSub, googleSub));
    await this.db.orm.delete(sessions).where(lt(sessions.expiresAt, NOW));

    const token = randomBytes(32).toString("base64url");
    await this.db.orm.insert(sessions).values({
      idHash: hash(token),
      userId: user.id,
      expiresAt: toKst(Date.now() + SESSION_AGE),
    });
    return token;
  }

  async findUserId(token: string | undefined): Promise<string | null> {
    if (!token) return null;
    const [session] = await this.db.orm
      .select({ userId: sessions.userId })
      .from(sessions)
      .where(and(eq(sessions.idHash, hash(token)), gt(sessions.expiresAt, NOW)));
    return session?.userId ?? null;
  }

  async delete(token: string | undefined) {
    if (!token) return;
    await this.db.orm.delete(sessions).where(eq(sessions.idHash, hash(token)));
  }

  /** 세션과 진도는 외래 키를 따라 함께 지워진다 */
  async deleteUser(userId: string) {
    await this.db.orm.delete(users).where(eq(users.id, userId));
  }
}
