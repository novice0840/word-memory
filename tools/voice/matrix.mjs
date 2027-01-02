// GitHub Actions가 나눠 맡을 작업 목록. 목소리 하나씩 차례로 끝나게 순서를 둔다
import { readFileSync } from "node:fs";

const { voices, shards } = JSON.parse(
  readFileSync(new URL("run.json", import.meta.url), "utf8")
);
const include = voices.flatMap(({ id, name }) =>
  Array.from({ length: shards }, (_, shard) => ({ voice: id, name, shard }))
);
console.log(`matrix=${JSON.stringify({ include })}`);
