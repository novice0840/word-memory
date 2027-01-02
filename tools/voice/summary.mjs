// 조각마다 나온 report를 모아 이슈 댓글을 만든다: node summary.mjs <폴더>
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const dir = process.argv[2];
const files = readdirSync(dir, { recursive: true }).map(String);
const { voices, shards } = JSON.parse(
  readFileSync(new URL("run.json", import.meta.url), "utf8")
);
const reports = files
  .filter((file) => /report-.*\.json$/.test(file))
  .map((file) => JSON.parse(readFileSync(join(dir, file), "utf8")));

const rows = voices.map(({ id, name }) => {
  const own = reports.filter(({ voice }) => voice === id);
  const mp3 = files.filter((file) => file.endsWith(".mp3") && file.includes(id));
  const bytes = mp3.reduce((sum, file) => sum + statSync(join(dir, file)).size, 0);
  const sentences = own.flatMap((report) => report.sentences);
  const count = (status) =>
    sentences.filter((sentence) => sentence.status === status).length;
  return `| ${name} | ${own.length}/${shards} | ${mp3.length.toLocaleString()} | ${(bytes / 1e6).toFixed(1)}MB | ${count("corrected")} | ${count("unresolved")} |`;
});

console.log(`| 목소리 | 끝난 조각 | 음성 파일 | 용량 | 읽기를 고친 예문 | 고치지 못한 예문 |
|---|---:|---:|---:|---:|---:|
${rows.join("\n")}`);
