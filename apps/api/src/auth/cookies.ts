import type { CookieOptions, Request } from "express";

export const SESSION_COOKIE = "session";
export const LOGIN_COOKIE = "login";

export const getCookie = (request: Request, name: string) =>
  request.headers.cookie
    ?.split("; ")
    .find((cookie) => cookie.startsWith(`${name}=`))
    ?.slice(name.length + 1);

/** 네 앱과 이 서버는 같은 도메인이라 SameSite=Lax여도 앱의 요청에 쿠키가 실린다 */
export const cookieOptions = (apiUrl: string, path = "/"): CookieOptions => ({
  httpOnly: true,
  secure: apiUrl.startsWith("https:"),
  sameSite: "lax",
  path,
});
