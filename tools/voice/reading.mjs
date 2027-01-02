const VOWELS = {
  a: "あかさたなはまやらわがざだばぱぁゃゎ",
  i: "いきしちにひみりぎじぢびぴぃゐ",
  u: "うくすつぬふむゆるぐずづぶぷぅゅゔ",
  e: "えけせてねへめれげぜでべぺぇゑ",
  o: "おこそとのほもよろをごぞどぼぽぉょ",
};
const LONG = { a: "あ", i: "い", u: "う", e: "え", o: "お" };
// 표기는 다르지만 소리는 같은 글자
const SAME_SOUND = { を: "お", ぢ: "じ", づ: "ず", ゐ: "い", ゑ: "え" };
// 후리가나가 없는 は와 へ는 조사일 수 있다
const PARTICLE = { は: "はわ", へ: "へえ" };
// 一回을 いちかい로 적은 것처럼, 후리가나는 촉음으로 바뀌는 소리를 그대로 적기도 한다
const GEMINATE = { つ: "つっ", ち: "ちっ", く: "くっ", き: "きっ" };

const vowelOf = (kana) =>
  Object.keys(VOWELS).find((vowel) => VOWELS[vowel].includes(kana));

/**
 * 가나를 소리 목록으로 바꾼다. 항목마다 그 자리에 올 수 있는 글자를 담고,
 * 후리가나가 없어 읽는 법을 모르는 글자는 null로 둔다.
 */
const toSounds = (parts) => {
  const sounds = [];
  let previous = "";
  for (const { text, hasFurigana } of parts) {
    const hiragana = text
      .normalize("NFKC")
      .replace(/[ァ-ヴ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
    for (const char of hiragana) {
      if (/[\p{Script=Han}々〆ヵヶa-zA-Z0-9%]/u.test(char)) {
        if (sounds.at(-1) !== null) sounds.push(null);
        previous = "";
        continue;
      }
      if (!/[ぁ-ゖー]/.test(char)) continue;
      const vowel = vowelOf(previous || " ");
      let kana = char;
      if (char === "ー") kana = LONG[vowel];
      else if (char === "う" && vowel === "o") kana = "お";
      else if (char === "い" && vowel === "e") kana = "え";
      if (!kana) continue;
      previous = kana;
      kana = SAME_SOUND[kana] ?? kana;
      // 모르는 글자 바로 뒤의 い, う는 앞소리에 따라 장음일 수 있다
      if (sounds.at(-1) === null && (char === "い" || char === "う")) {
        sounds.push(char === "い" ? "いえ" : "うお");
        continue;
      }
      sounds.push(
        (hasFurigana ? GEMINATE[kana] : (PARTICLE[kana] ?? GEMINATE[kana])) ?? kana
      );
    }
  }
  return sounds;
};

const toPattern = (sounds) =>
  sounds.map((sound) => (sound === null ? ".*" : `[${sound}]`)).join("");

/** 엔진이 읽은 가나가 데이터의 후리가나와 맞는지, 앞에서부터 몇 소리나 맞는지 본다 */
export const createMatcher = (parts) => {
  const expected = toSounds(
    parts.map(({ text, reading }) => ({
      text: reading ?? text,
      hasFurigana: reading !== null,
    }))
  );
  const whole = new RegExp(`^${toPattern(expected)}$`);

  return {
    isPartial: expected.includes(null),
    match: (kana) => {
      const actual = toSounds([{ text: kana, hasFurigana: true }])
        .map((sound) => sound[0])
        .join("");
      if (whole.test(actual)) return { isSame: true, score: Infinity };
      let score = expected.length - 1;
      while (
        score > 0 &&
        !new RegExp(`^${toPattern(expected.slice(0, score))}`).test(actual)
      )
        score -= 1;
      return { isSame: false, score };
    },
  };
};

const toKatakana = (text) =>
  text.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));

const join = (parts, forced) =>
  parts.map(({ text }, i) => forced.get(i) ?? text).join("");

/**
 * 후리가나대로 읽히는 문장을 찾는다. 한자가 있어야 억양이 자연스러우므로
 * 틀리게 읽는 글자만 가나로 바꾼다.
 */
export const findReadableText = async (parts, readKana) => {
  const matcher = createMatcher(parts);
  const evaluate = async (forced) => {
    const text = join(parts, forced);
    const kana = await readKana(text);
    return { forced, text, kana, ...matcher.match(kana) };
  };
  const first = await evaluate(new Map());
  const rubies = parts.flatMap(({ reading }, i) => (reading ? [i] : []));
  const force = (base, indexes, convert = (text) => text) =>
    new Map([...base, ...indexes.map((i) => [i, convert(parts[i].reading)])]);

  let best = first;
  for (let round = 0; round < 5 && !best.isSame; round += 1) {
    const rest = rubies.filter((i) => !best.forced.has(i));
    const candidates = [
      ...rest.map((i) => force(best.forced, [i])),
      ...rest.slice(1).map((i, n) => force(best.forced, [rest[n], i])),
      ...rest.map((i) => force(best.forced, [i], toKatakana)),
    ];
    let next = best;
    for (const candidate of candidates) {
      const result = await evaluate(candidate);
      if (result.score > next.score) next = result;
      if (next.isSame) break;
    }
    if (next === best) break;
    best = next;
  }
  if (!best.isSame) {
    for (const convert of [(text) => text, toKatakana]) {
      const result = await evaluate(force(new Map(), rubies, convert));
      if (result.score > best.score) best = result;
      if (best.isSame) break;
    }
  }

  const status = !best.isSame
    ? "unresolved"
    : best !== first
      ? "corrected"
      : matcher.isPartial
        ? "unchecked"
        : "ok";
  return { text: best.text, kana: best.kana, firstKana: first.kana, status };
};
