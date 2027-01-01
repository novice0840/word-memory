import { Inject, Injectable, type OnModuleDestroy, type OnModuleInit } from "@nestjs/common";
import { createPool, type Pool, type PoolConnection } from "mysql2/promise";
import { CONFIG, type Env } from "./config.js";

// 이미 배포한 항목은 고치지 않고 뒤에 추가한다. 시각은 모두 밀리초 단위 UTC다.
const MIGRATIONS = [
  `CREATE TABLE users (
    id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
    google_sub VARCHAR(255) CHARACTER SET ascii COLLATE ascii_bin NOT NULL UNIQUE,
    version INT UNSIGNED NOT NULL DEFAULT 0,
    created_at BIGINT NOT NULL
  )`,
  `CREATE TABLE sessions (
    id_hash BINARY(32) PRIMARY KEY,
    user_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    expires_at BIGINT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
  )`,
  `CREATE TABLE word_progress (
    user_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    language VARCHAR(16) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    level VARCHAR(16) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    word_id INT UNSIGNED NOT NULL,
    memorized BOOLEAN NOT NULL,
    changed_at BIGINT NOT NULL,
    version INT UNSIGNED NOT NULL,
    PRIMARY KEY (user_id, language, level, word_id),
    KEY changes (user_id, language, version),
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
  )`,
  `CREATE TABLE level_position (
    user_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    language VARCHAR(16) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    level VARCHAR(16) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    word_id INT UNSIGNED NOT NULL,
    changed_at BIGINT NOT NULL,
    version INT UNSIGNED NOT NULL,
    PRIMARY KEY (user_id, language, level),
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
  )`,
];

@Injectable()
export class Database implements OnModuleInit, OnModuleDestroy {
  readonly pool: Pool;

  constructor(@Inject(CONFIG) config: Env) {
    this.pool = createPool({ uri: config.DATABASE_URL, connectionLimit: 5 });
  }

  async onModuleInit() {
    const connection = await this.pool.getConnection();
    try {
      // 배포 중에는 새 서버와 옛 서버가 함께 떠 있을 수 있어서 한 번에 하나만 실행한다
      await connection.query("SELECT GET_LOCK('word_memory_migrate', 30)");
      await connection.query(
        "CREATE TABLE IF NOT EXISTS migrations (id INT PRIMARY KEY)"
      );
      const [rows] = await connection.query<never[]>("SELECT id FROM migrations");
      for (let id = rows.length; id < MIGRATIONS.length; id++) {
        await connection.query(MIGRATIONS[id]);
        await connection.query("INSERT INTO migrations VALUES (?)", [id]);
      }
    } finally {
      await connection.query("SELECT RELEASE_LOCK('word_memory_migrate')");
      connection.release();
    }
  }

  onModuleDestroy() {
    return this.pool.end();
  }

  async transaction<T>(work: (connection: PoolConnection) => Promise<T>) {
    const connection = await this.pool.getConnection();
    try {
      await connection.beginTransaction();
      const result = await work(connection);
      await connection.commit();
      return result;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }
}
