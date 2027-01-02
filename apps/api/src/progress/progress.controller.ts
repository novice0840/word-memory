import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import type { z } from "zod";
import { UserGuard, UserId } from "../auth/user.guard.js";
import { loadSchema, saveSchema } from "./progress.schema.js";
import { ProgressService } from "./progress.service.js";

const parse = <T>(schema: z.ZodType<T>, value: unknown) => {
  const { success, data } = schema.safeParse(value);
  if (!success) throw new BadRequestException();
  return data;
};

@Controller("progress")
@UseGuards(UserGuard)
export class ProgressController {
  constructor(private readonly progress: ProgressService) {}

  @Get()
  load(@UserId() userId: string, @Query() query: unknown) {
    return this.progress.load(userId, parse(loadSchema, query).language);
  }

  @Post()
  @HttpCode(204)
  save(@UserId() userId: string, @Body() body: unknown) {
    return this.progress.save(userId, parse(saveSchema, body));
  }

  /** 이 주소를 쓰는 이전 화면을 열어 둔 기기가 없어지면 version 컬럼과 함께 지운다 */
  @Post("sync")
  @HttpCode(200)
  async sync(@UserId() userId: string, @Body() body: unknown) {
    const request = parse(saveSchema, body);
    await this.progress.save(userId, request);
    return this.progress.loadForOldClient(userId, request.language);
  }
}
