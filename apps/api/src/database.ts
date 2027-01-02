import { Inject, Injectable, type OnModuleDestroy, type OnModuleInit } from "@nestjs/common";
import { drizzle, type MySql2Database } from "drizzle-orm/mysql2";
import { migrate } from "drizzle-orm/mysql2/migrator";
import { createPool, type Pool } from "mysql2/promise";
import { CONFIG, type Env } from "./config.js";

@Injectable()
export class Database implements OnModuleInit, OnModuleDestroy {
  private readonly pool: Pool;
  readonly orm: MySql2Database;

  constructor(@Inject(CONFIG) config: Env) {
    this.pool = createPool({ uri: config.DATABASE_URL, connectionLimit: 5 });
    // DB를 직접 열어 봐도 알아보기 쉽게 시각을 한국 시간으로 저장한다
    this.pool.on("connection", (connection) => {
      connection.query("SET time_zone = '+09:00'");
    });
    this.orm = drizzle({ client: this.pool });
  }

  async onModuleInit() {
    const connection = await this.pool.getConnection();
    try {
      // 배포 중에는 새 서버와 옛 서버가 함께 떠 있을 수 있어서 한 번에 하나만 실행한다
      await connection.query("SELECT GET_LOCK('word_memory_migrate', 30)");
      // 서버는 늘 apps/api에서 실행한다
      await migrate(this.orm, { migrationsFolder: "drizzle" });
    } finally {
      await connection.query("SELECT RELEASE_LOCK('word_memory_migrate')");
      connection.release();
    }
  }

  onModuleDestroy() {
    return this.pool.end();
  }
}
