import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import type { NextFunction, Request, Response } from "express";
import { AppModule } from "./app.module.js";
import type { Env } from "./config.js";

export const createApp = async (config: Env) => {
  const app = await NestFactory.create<NestExpressApplication>(AppModule.create(config), {
    logger: ["log", "warn", "error"],
  });
  // Railway의 프록시 한 겹만 믿는다. 그래야 요청 횟수를 실제 사용자 IP로 센다
  app.set("trust proxy", 1);
  app.disable("x-powered-by");
  // 처음 로그인하면 기기에 있던 진도를 한꺼번에 보낸다. 일본어 전체가 약 0.4MB다
  app.useBodyParser("json", { limit: "1mb" });
  app.enableCors({ origin: config.WEB_ORIGINS, credentials: true, maxAge: 86_400 });

  // 같은 도메인의 다른 사이트가 보낸 요청에도 쿠키가 실리므로 어디서 보냈는지 확인한다
  app.use((request: Request, response: Response, next: NextFunction) => {
    const isRead = ["GET", "HEAD", "OPTIONS"].includes(request.method);
    if (isRead || config.WEB_ORIGINS.includes(request.headers.origin ?? "")) next();
    else response.sendStatus(403);
  });
  app.enableShutdownHooks();
  return app;
};
