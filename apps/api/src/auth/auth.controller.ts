import { randomBytes } from "node:crypto";
import {
  Controller,
  Delete,
  Get,
  HttpCode,
  Inject,
  Logger,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import type { Request, Response } from "express";
import { CONFIG, type Env } from "../config.js";
import { cookieOptions, getCookie, LOGIN_COOKIE, SESSION_COOKIE } from "./cookies.js";
import { Google } from "./google.js";
import { SESSION_AGE, Sessions } from "./sessions.js";
import { UserGuard, UserId } from "./user.guard.js";

const CALLBACK_PATH = "/auth/google/callback";
const random = () => randomBytes(32).toString("base64url");

@Controller()
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(
    @Inject(CONFIG) private readonly config: Env,
    private readonly google: Google,
    private readonly sessions: Sessions
  ) {}

  /** 아무 주소로나 돌려보내면 피싱에 쓰일 수 있어서 우리 앱 주소만 받는다 */
  private findOrigin(value: string | undefined) {
    const origins = this.config.WEB_ORIGINS;
    return origins.find((origin) => origin === value) ?? origins[0];
  }

  @Get("auth/google")
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  login(@Query("origin") origin: string | undefined, @Res() response: Response) {
    const [state, verifier] = [random(), random()];
    response.cookie(
      LOGIN_COOKIE,
      [state, verifier, this.config.WEB_ORIGINS.indexOf(this.findOrigin(origin))].join("."),
      { ...cookieOptions(this.config.API_URL, CALLBACK_PATH), maxAge: 10 * 60 * 1000 }
    );
    response.redirect(this.google.loginUrl(state, verifier));
  }

  @Get("auth/google/callback")
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  async callback(
    @Query("code") code: unknown,
    @Query("state") state: unknown,
    @Query("error") error: unknown,
    @Req() request: Request,
    @Res() response: Response
  ) {
    const [savedState, verifier, index] =
      getCookie(request, LOGIN_COOKIE)?.split(".") ?? [];
    const origin = this.findOrigin(this.config.WEB_ORIGINS[Number(index)]);
    response.clearCookie(LOGIN_COOKIE, cookieOptions(this.config.API_URL, CALLBACK_PATH));

    // 사용자가 Google 화면에서 취소했다
    if (error === "access_denied") return response.redirect(origin);

    try {
      // 이 브라우저가 시작한 로그인인지 확인한다. 남의 계정으로 로그인시키는 공격을 막는다
      if (!savedState || state !== savedState || typeof code !== "string") {
        throw new Error("로그인 요청이 만료됐거나 올바르지 않습니다");
      }
      const token = await this.sessions.create(await this.google.getSub(code, verifier));
      response.cookie(SESSION_COOKIE, token, {
        ...cookieOptions(this.config.API_URL),
        maxAge: SESSION_AGE,
      });
      response.redirect(origin);
    } catch (reason) {
      this.logger.warn(reason);
      response.redirect(`${origin}/?login=failed`);
    }
  }

  @Post("auth/logout")
  @HttpCode(204)
  async logout(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    await this.sessions.delete(getCookie(request, SESSION_COOKIE));
    response.clearCookie(SESSION_COOKIE, cookieOptions(this.config.API_URL));
  }

  /** 로그인하지 않은 것은 오류가 아니므로 401 대신 null로 답한다 */
  @Get("me")
  async me(@Req() request: Request) {
    return { userId: await this.sessions.findUserId(getCookie(request, SESSION_COOKIE)) };
  }

  @Delete("me")
  @HttpCode(204)
  @UseGuards(UserGuard)
  async deleteMe(
    @UserId() userId: string,
    @Res({ passthrough: true }) response: Response
  ) {
    await this.sessions.deleteUser(userId);
    response.clearCookie(SESSION_COOKIE, cookieOptions(this.config.API_URL));
  }
}
