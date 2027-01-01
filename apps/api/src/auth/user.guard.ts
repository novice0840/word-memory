import {
  createParamDecorator,
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from "@nestjs/common";
import type { Request } from "express";
import { getCookie, SESSION_COOKIE } from "./cookies.js";
import { Sessions } from "./sessions.js";

type UserRequest = Request & { userId?: string };

@Injectable()
export class UserGuard implements CanActivate {
  constructor(private readonly sessions: Sessions) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<UserRequest>();
    const userId = await this.sessions.findUserId(getCookie(request, SESSION_COOKIE));
    if (!userId) throw new UnauthorizedException();
    request.userId = userId;
    return true;
  }
}

/** UserGuard를 통과한 회원의 ID */
export const UserId = createParamDecorator(
  (_: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<UserRequest>().userId
);
