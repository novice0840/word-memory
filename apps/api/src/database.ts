import { Inject, Injectable, type OnModuleDestroy, type OnModuleInit } from "@nestjs/common";
import { createPool, type Pool } from "mysql2/promise";
import { CONFIG, type Env } from "./config.js";

/** DB를 직접 열어 봐도 알아보기 쉽게 시각을 한국 시간으로 저장한다 */
const TIME_ZONE = "+09:00";

// 예전에는 시각을 밀리초 단위 UTC 숫자로 저장했다. 그때의 기본값과, 숫자를 한국 시간으로 바꾸는 식이다
const NOW = "(CAST(UNIX_TIMESTAMP(NOW(3)) * 1000 AS UNSIGNED))";
const toKst = (column: string) =>
  `TIMESTAMP('1970-01-01 09:00:00') + INTERVAL ${column} * 1000 MICROSECOND`;

const CREATED_AT = "DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)";
const UPDATED_AT = `${CREATED_AT} ON UPDATE CURRENT_TIMESTAMP(3)`;

// 이미 배포한 항목은 고치지 않고 뒤에 추가한다.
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
  // 전부터 있던 행의 새 시각은 이 마이그레이션을 실행한 때가 된다
  `ALTER TABLE users
    ALTER COLUMN created_at SET DEFAULT ${NOW},
    ADD COLUMN updated_at BIGINT NOT NULL DEFAULT ${NOW}`,
  `ALTER TABLE sessions ADD COLUMN created_at BIGINT NOT NULL DEFAULT ${NOW}`,
  `ALTER TABLE word_progress
    ALTER COLUMN version SET DEFAULT 0,
    DROP KEY changes,
    ADD COLUMN created_at BIGINT NOT NULL DEFAULT ${NOW},
    ADD COLUMN updated_at BIGINT NOT NULL DEFAULT ${NOW}`,
  `ALTER TABLE level_position
    ALTER COLUMN version SET DEFAULT 0,
    ADD COLUMN created_at BIGINT NOT NULL DEFAULT ${NOW},
    ADD COLUMN updated_at BIGINT NOT NULL DEFAULT ${NOW}`,
  "ALTER TABLE users DROP COLUMN version",
  "ALTER TABLE word_progress DROP COLUMN version",
  "ALTER TABLE level_position DROP COLUMN version",
  // 숫자를 날짜로 바로 바꿀 수 없어서, 새 컬럼에 옮긴 뒤 이름을 넘겨받는다.
  // 행이 있으면 기본값 없이 추가할 수 없으므로, 기본값은 이름을 바꿀 때 없앤다
  `ALTER TABLE users
    ADD COLUMN new_created_at ${CREATED_AT},
    ADD COLUMN new_updated_at ${UPDATED_AT}`,
  `UPDATE users SET
    new_created_at = ${toKst("created_at")},
    new_updated_at = ${toKst("updated_at")}`,
  `ALTER TABLE users
    DROP COLUMN created_at, RENAME COLUMN new_created_at TO created_at,
    DROP COLUMN updated_at, RENAME COLUMN new_updated_at TO updated_at`,
  `ALTER TABLE sessions
    ADD COLUMN new_expires_at ${CREATED_AT},
    ADD COLUMN new_created_at ${CREATED_AT}`,
  `UPDATE sessions SET
    new_expires_at = ${toKst("expires_at")},
    new_created_at = ${toKst("created_at")}`,
  `ALTER TABLE sessions
    DROP COLUMN expires_at, CHANGE COLUMN new_expires_at expires_at DATETIME(3) NOT NULL,
    DROP COLUMN created_at, RENAME COLUMN new_created_at TO created_at`,
  `ALTER TABLE word_progress
    ADD COLUMN new_created_at ${CREATED_AT},
    ADD COLUMN new_updated_at ${UPDATED_AT}`,
  `UPDATE word_progress SET
    new_created_at = ${toKst("created_at")},
    new_updated_at = ${toKst("updated_at")}`,
  `ALTER TABLE word_progress
    DROP COLUMN changed_at,
    DROP COLUMN created_at, RENAME COLUMN new_created_at TO created_at,
    DROP COLUMN updated_at, RENAME COLUMN new_updated_at TO updated_at`,
  `ALTER TABLE level_position
    ADD COLUMN new_changed_at ${CREATED_AT},
    ADD COLUMN new_created_at ${CREATED_AT},
    ADD COLUMN new_updated_at ${UPDATED_AT}`,
  `UPDATE level_position SET
    new_changed_at = ${toKst("changed_at")},
    new_created_at = ${toKst("created_at")},
    new_updated_at = ${toKst("updated_at")}`,
  `ALTER TABLE level_position
    DROP COLUMN changed_at, CHANGE COLUMN new_changed_at changed_at DATETIME(3) NOT NULL,
    DROP COLUMN created_at, RENAME COLUMN new_created_at TO created_at,
    DROP COLUMN updated_at, RENAME COLUMN new_updated_at TO updated_at`,
];

@Injectable()
export class Database implements OnModuleInit, OnModuleDestroy {
  readonly pool: Pool;

  constructor(@Inject(CONFIG) config: Env) {
    // timezone은 Date 값을 바꿀 때, time_zone은 DB가 지금 시각을 구할 때 쓴다. 둘 다 맞춰야 한다
    this.pool = createPool({
      uri: config.DATABASE_URL,
      connectionLimit: 5,
      timezone: TIME_ZONE,
    });
    this.pool.on("connection", (connection) => {
      connection.query(`SET time_zone = '${TIME_ZONE}'`);
    });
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
}
