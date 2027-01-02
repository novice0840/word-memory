import { Injectable } from "@nestjs/common";
import { and, asc, count, eq } from "drizzle-orm";
import { Database } from "../database.js";
import { sentences, words } from "../schema.js";

@Injectable()
export class WordsService {
  constructor(private readonly db: Database) {}

  /** 단어를 모두 받지 않고도 첫 화면을 그릴 수 있게, 급수마다 단어 수와 첫 단어를 준다 */
  async findLevels(language: string) {
    const totals = await this.db.orm
      .select({ level: words.level, total: count() })
      .from(words)
      .where(eq(words.language, language))
      .groupBy(words.level);
    const firstWords = await this.db.orm
      .select({
        level: words.level,
        original: words.original,
        pronunciation: words.pronunciation,
      })
      .from(words)
      .where(and(eq(words.language, language), eq(words.id, 1)));
    return firstWords.map(({ level, ...firstWord }) => ({
      level,
      total: totals.find((row) => row.level === level)?.total,
      firstWord,
    }));
  }

  /** 번호 순서대로 준다. n번 단어가 n번째에 온다 */
  async findWords(language: string, level: string) {
    const rows = await this.db.orm
      .select({
        id: words.id,
        original: words.original,
        pronunciation: words.pronunciation,
        koreans: words.koreans,
      })
      .from(words)
      .where(and(eq(words.language, language), eq(words.level, level)))
      .orderBy(asc(words.id));
    const sentenceRows = await this.db.orm
      .select({
        wordId: sentences.wordId,
        original: sentences.original,
        korean: sentences.korean,
      })
      .from(sentences)
      .where(and(eq(sentences.language, language), eq(sentences.level, level)))
      .orderBy(asc(sentences.id));

    const result = new Map(
      rows.map(({ id, ...word }) => [
        id,
        { ...word, sentences: [] as { original: string; korean: string }[] },
      ])
    );
    for (const { wordId, ...sentence } of sentenceRows) {
      result.get(wordId)?.sentences.push(sentence);
    }
    return [...result.values()];
  }
}
