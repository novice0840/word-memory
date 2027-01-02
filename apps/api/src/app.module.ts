import { Controller, Get, Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { AuthController } from "./auth/auth.controller.js";
import { Google } from "./auth/google.js";
import { Sessions } from "./auth/sessions.js";
import { CONFIG, type Env } from "./config.js";
import { Database } from "./database.js";
import { ProgressController } from "./progress/progress.controller.js";
import { ProgressService } from "./progress/progress.service.js";
import { WordsController } from "./words/words.controller.js";
import { WordsService } from "./words/words.service.js";

@Controller("health")
class HealthController {
  @Get()
  check() {
    return { ok: true };
  }
}

@Module({})
export class AppModule {
  static create(config: Env) {
    return {
      module: AppModule,
      imports: [ThrottlerModule.forRoot([{ limit: 120, ttl: 60_000 }])],
      controllers: [HealthController, AuthController, ProgressController, WordsController],
      providers: [
        { provide: CONFIG, useValue: config },
        { provide: APP_GUARD, useClass: ThrottlerGuard },
        Database,
        Google,
        Sessions,
        ProgressService,
        WordsService,
      ],
    };
  }
}
