import { extractReading, removeFurigana } from "./word.ts";

/**
 * 미리 만든 음성 파일의 이름 (cyrb53). 글자가 같아도 읽는 법이 다르면 다른 파일이다.
 * tools/voice도 이 함수로 이름을 붙이므로, 바꾸면 만들어 둔 음성을 모두 다시 만들어야 한다.
 */
export const getVoiceKey = (original: string) => {
  const source = `${removeFurigana(original).trim()}|${extractReading(original).trim()}`;
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < source.length; i += 1) {
    const code = source.charCodeAt(i);
    h1 = Math.imul(h1 ^ code, 2654435761);
    h2 = Math.imul(h2 ^ code, 1597334677);
  }
  h1 =
    Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^
    Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 =
    Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^
    Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
};

/** 이 시간 안에 소리가 나지 않으면 기다리지 않고 브라우저 음성으로 넘어간다 */
const START_TIMEOUT = 4000;

const preloaded = new Map<string, HTMLAudioElement>();
let current: HTMLAudioElement | null = null;

/** 지금 단어의 음성을 미리 받아 둔다. 이전 단어의 것은 버린다 */
export const preloadVoices = (urls: string[]) => {
  preloaded.clear();
  for (const url of urls) {
    const audio = new Audio();
    audio.preload = "auto";
    audio.src = url;
    preloaded.set(url, audio);
  }
};

export const stopVoice = () => current?.pause();

/** 다 읽거나 중간에 멈추면 끝난다. 받지 못하거나 재생할 수 없으면 실패한다 */
export const playVoice = (url: string, rate: number): Promise<void> => {
  stopVoice();
  // 미리 받다가 실패한 것은 연결이 돌아왔을 수 있으니 새로 받는다
  const ready = preloaded.get(url);
  const audio = ready && !ready.error ? ready : new Audio(url);
  current = audio;

  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error("음성을 제때 받지 못했습니다."));
      audio.pause();
    }, START_TIMEOUT);
    const fail = (error: unknown) => {
      clearTimeout(timer);
      reject(error);
    };
    audio.onplaying = () => clearTimeout(timer);
    audio.onended = audio.onpause = () => {
      clearTimeout(timer);
      resolve();
    };
    audio.onerror = () => fail(audio.error);
    audio.currentTime = 0;
    audio.playbackRate = rate;
    audio.play().catch((error: unknown) => {
      // 소리가 나기 전에 멈춘 것은 실패가 아니다
      if (error instanceof DOMException && error.name === "AbortError") {
        clearTimeout(timer);
        resolve();
      } else fail(error);
    });
  });
};
