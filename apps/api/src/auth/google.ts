import { createHash } from "node:crypto";
import { Inject, Injectable } from "@nestjs/common";
import { z } from "zod";
import { CONFIG, type Env } from "../config.js";

const claimsSchema = z.object({
  iss: z.enum(["https://accounts.google.com", "accounts.google.com"]),
  aud: z.string(),
  sub: z.string().min(1).max(255),
});

@Injectable()
export class Google {
  constructor(@Inject(CONFIG) private readonly config: Env) {}

  private get redirectUri() {
    return new URL("/auth/google/callback", this.config.API_URL).href;
  }

  loginUrl(state: string, verifier: string) {
    const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    url.search = new URLSearchParams({
      client_id: this.config.GOOGLE_CLIENT_ID,
      redirect_uri: this.redirectUri,
      response_type: "code",
      // 이메일과 이름은 쓰지 않으므로 요청하지 않는다
      scope: "openid",
      prompt: "select_account",
      state,
      code_challenge: createHash("sha256").update(verifier).digest("base64url"),
      code_challenge_method: "S256",
    }).toString();
    return url.href;
  }

  /** 로그인 코드를 Google 계정의 고유 번호로 바꾼다 */
  async getSub(code: string, verifier: string) {
    const response = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      body: new URLSearchParams({
        client_id: this.config.GOOGLE_CLIENT_ID,
        client_secret: this.config.GOOGLE_CLIENT_SECRET,
        redirect_uri: this.redirectUri,
        grant_type: "authorization_code",
        code,
        code_verifier: verifier,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error(`Google 토큰 요청 실패: ${response.status}`);

    // Google에서 HTTPS로 직접 받은 토큰이라 서명은 다시 확인하지 않아도 된다
    const { id_token } = z.object({ id_token: z.string() }).parse(await response.json());
    const payload = Buffer.from(id_token.split(".")[1], "base64url").toString();
    const claims = claimsSchema.parse(JSON.parse(payload));
    if (claims.aud !== this.config.GOOGLE_CLIENT_ID) {
      throw new Error("다른 앱에 발급된 토큰입니다");
    }
    return claims.sub;
  }
}
