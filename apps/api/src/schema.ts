import { sql } from "drizzle-orm";
import {
  boolean,
  customType,
  datetime,
  foreignKey,
  index,
  int,
  mysqlTable,
  primaryKey,
  unique,
} from "drizzle-orm/mysql-core";

// 번호와 정해진 이름만 담는 컬럼이다. 대소문자를 구분하고, 키가 차지하는 크기를 줄인다
const ASCII = "CHARACTER SET ascii COLLATE ascii_bin";
const asciiChar = (name: string, length: number) =>
  customType<{ data: string }>({ dataType: () => `char(${length}) ${ASCII}` })(name);
const asciiVarchar = (name: string, length: number) =>
  customType<{ data: string }>({ dataType: () => `varchar(${length}) ${ASCII}` })(name);
const binary = (name: string, length: number) =>
  customType<{ data: Buffer }>({ dataType: () => `binary(${length})` })(name);

// Drizzle은 Date를 UTC로 바꿔 저장하므로, 한국 시간을 그대로 담도록 문자열로 다룬다
const kst = (name: string) => datetime(name, { mode: "string", fsp: 3 }).notNull();
const createdAt = () => kst("created_at").default(sql`CURRENT_TIMESTAMP(3)`);
const updatedAt = () =>
  kst("updated_at").default(sql`CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)`);

/** 시각 컬럼에 넣을 한국 시간 */
export const toKst = (milliseconds: number) =>
  new Date(milliseconds + 9 * 60 * 60 * 1000).toISOString().slice(0, -1).replace("T", " ");

export const users = mysqlTable(
  "users",
  {
    id: asciiChar("id", 36).primaryKey(),
    googleSub: asciiVarchar("google_sub", 255).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [unique("google_sub").on(table.googleSub)]
);

export const sessions = mysqlTable(
  "sessions",
  {
    /** 토큰은 해시로만 저장해, DB가 유출돼도 그 값으로 로그인할 수 없게 한다 */
    idHash: binary("id_hash", 32).primaryKey(),
    userId: asciiChar("user_id", 36).notNull(),
    expiresAt: kst("expires_at"),
    createdAt: createdAt(),
  },
  (table) => [
    index("user_id").on(table.userId),
    foreignKey({
      name: "sessions_ibfk_1",
      columns: [table.userId],
      foreignColumns: [users.id],
    }).onDelete("cascade"),
  ]
);

export const wordProgress = mysqlTable(
  "word_progress",
  {
    userId: asciiChar("user_id", 36).notNull(),
    language: asciiVarchar("language", 16).notNull(),
    level: asciiVarchar("level", 16).notNull(),
    wordId: int("word_id", { unsigned: true }).notNull(),
    memorized: boolean("memorized").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.language, table.level, table.wordId] }),
    foreignKey({
      name: "word_progress_ibfk_1",
      columns: [table.userId],
      foreignColumns: [users.id],
    }).onDelete("cascade"),
  ]
);

/** 급수마다 마지막으로 보던 단어 */
export const levelPosition = mysqlTable(
  "level_position",
  {
    userId: asciiChar("user_id", 36).notNull(),
    language: asciiVarchar("language", 16).notNull(),
    level: asciiVarchar("level", 16).notNull(),
    wordId: int("word_id", { unsigned: true }).notNull(),
    /** 사용자가 기기에서 그 단어를 본 시각. 서버가 행을 고친 updated_at과 다르다 */
    changedAt: kst("changed_at"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.language, table.level] }),
    foreignKey({
      name: "level_position_ibfk_1",
      columns: [table.userId],
      foreignColumns: [users.id],
    }).onDelete("cascade"),
  ]
);
