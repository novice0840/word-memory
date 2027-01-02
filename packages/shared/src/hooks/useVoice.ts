import { useLanguage } from "../context/LanguageContext";
import { getVoiceKey } from "../utils";
import { useLocalStorage } from "./useLocalStorage";

export const VOICE_KEY = "voice";
export const VOICE_RATE_KEY = "voiceRate";
/** 미리 만든 음성 대신 기기의 음성을 쓴다는 선택 */
export const BROWSER_VOICE = "browser";
export const VOICE_RATES = [0.8, 1, 1.2];

/** 이 기기에서 고른 목소리와 속도. 음성이 없는 앱이거나 기기 음성을 골랐으면 getUrl이 없다 */
export const useVoice = () => {
  const { voices } = useLanguage();
  const storedId = useLocalStorage(VOICE_KEY);
  const storedRate = Number(useLocalStorage(VOICE_RATE_KEY));

  const isBrowser = !voices || storedId === BROWSER_VOICE;
  const voice = isBrowser
    ? undefined
    : (voices.options.find(({ id }) => id === storedId) ?? voices.options[0]);

  return {
    voiceId: voice?.id ?? BROWSER_VOICE,
    rate: voices && VOICE_RATES.includes(storedRate) ? storedRate : 1,
    getUrl:
      voices &&
      voice &&
      ((original: string) => getVoiceUrl(voices.baseUrl, voice.id, original)),
  };
};

export const getVoiceUrl = (baseUrl: string, id: string, original: string) =>
  `${baseUrl}/${id}/${getVoiceKey(original)}.mp3`;
