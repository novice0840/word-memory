import { Controller, Get, NotFoundException, Param } from "@nestjs/common";
import { LEVELS } from "../levels.js";
import { WordsService } from "./words.service.js";

/** 로그인하지 않아도 볼 수 있다. 앱은 이 응답을 저장해 두고 쓰므로 자주 부르지 않는다 */
@Controller("words")
export class WordsController {
  constructor(private readonly words: WordsService) {}

  @Get(":language")
  findLevels(@Param("language") language: string) {
    if (!Object.hasOwn(LEVELS, language)) throw new NotFoundException();
    return this.words.findLevels(language);
  }

  @Get(":language/:level")
  findWords(@Param("language") language: string, @Param("level") level: string) {
    if (!Object.hasOwn(LEVELS, language) || !LEVELS[language].includes(level)) {
      throw new NotFoundException();
    }
    return this.words.findWords(language, level);
  }
}
