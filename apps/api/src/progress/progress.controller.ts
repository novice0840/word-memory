import { BadRequestException, Body, Controller, HttpCode, Post, UseGuards } from "@nestjs/common";
import { UserGuard, UserId } from "../auth/user.guard.js";
import { syncSchema } from "./progress.schema.js";
import { ProgressService } from "./progress.service.js";

@Controller("progress")
@UseGuards(UserGuard)
export class ProgressController {
  constructor(private readonly progress: ProgressService) {}

  @Post("sync")
  @HttpCode(200)
  sync(@UserId() userId: string, @Body() body: unknown) {
    const { success, data } = syncSchema.safeParse(body);
    if (!success) throw new BadRequestException();
    return this.progress.sync(userId, data);
  }
}
