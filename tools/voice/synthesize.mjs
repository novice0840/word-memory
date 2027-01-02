// 사용법: node synthesize.mjs <목소리 id> <조각 번호> <저장할 폴더>
// VOICEVOX 엔진이 ENGINE_URL에 떠 있어야 하고 ffmpeg가 필요하다
import { execFile } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { promisify } from "node:util";
import { findReadableText } from "./reading.mjs";
import { getSentences } from "./sentences.mjs";

const ENGINE = process.env.ENGINE_URL ?? "http://127.0.0.1:50021";
const [voiceId, shard, outDir] = process.argv.slice(2);
const { voices, shards, only } = JSON.parse(
  readFileSync(new URL("run.json", import.meta.url), "utf8")
);
const voice = voices.find(({ id }) => id === voiceId);
if (!voice || !outDir) throw new Error("목소리 id, 조각 번호, 폴더가 필요하다");

const run = promisify(execFile);

const post = async (path, params, body) => {
  const query = new URLSearchParams({ speaker: voice.style, ...params });
  const response = await fetch(`${ENGINE}${path}?${query}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: body && JSON.stringify(body),
  });
  if (!response.ok)
    throw new Error(`${path} ${response.status} ${await response.text()}`);
  return response;
};
const getQuery = async (text) =>
  (await post("/audio_query", { text })).json();

const waitForEngine = async () => {
  for (let i = 0; i < 120; i += 1) {
    try {
      if ((await fetch(`${ENGINE}/version`)).ok) return;
    } catch {
      // 아직 뜨는 중이다
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error("엔진이 뜨지 않는다");
};

const voiceDir = join(outDir, voice.id);
mkdirSync(voiceDir, { recursive: true });
await waitForEngine();

const sentences = (await getSentences()).filter(({ text }) => !only || only.includes(text));
if (only && sentences.length < only.length)
  throw new Error(`찾지 못한 예문이 있다: ${sentences.length}/${only.length}`);
const mine = sentences.filter((_, i) => i % shards === Number(shard));
const report = [];
let audioSeconds = 0;
const startedAt = Date.now();

for (const [i, { key, level, text, parts }] of mine.entries()) {
  const file = join(voiceDir, `${key}.mp3`);
  const reading = await findReadableText(
    parts,
    async (candidate) => (await getQuery(candidate)).kana
  );
  report.push({ key, level, sentence: text, ...reading });
  if (existsSync(file)) continue;

  const query = await getQuery(reading.text);
  const wav = Buffer.from(
    await (await post("/synthesis", {}, query)).arrayBuffer()
  );
  audioSeconds += (wav.length - 44) / (query.outputSamplingRate * 2);
  const wavFile = join(outDir, `${voice.id}-${shard}.wav`);
  writeFileSync(wavFile, wav);
  await run("ffmpeg", [
    "-y", "-loglevel", "error", "-i", wavFile,
    "-ac", "1", "-c:a", "libmp3lame", "-b:a", "48k", file,
  ]);
  if (i % 100 === 99)
    console.log(`${i + 1}/${mine.length} ${Math.round((Date.now() - startedAt) / 1000)}초`);
}

const seconds = (Date.now() - startedAt) / 1000;
writeFileSync(
  join(outDir, `report-${voice.id}-${shard}.json`),
  JSON.stringify({ voice: voice.id, seconds, audioSeconds, sentences: report })
);
console.log(
  `${voice.name}: ${mine.length}개, ${seconds.toFixed(0)}초 (예문당 ${(seconds / mine.length).toFixed(2)}초)`
);
