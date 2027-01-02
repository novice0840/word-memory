import { useEffect, useState } from "react";
import { Smartphone, Volume2 } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import {
  BROWSER_VOICE,
  getVoiceUrl,
  useVoice,
  VOICE_KEY,
  VOICE_RATE_KEY,
  VOICE_RATES,
} from "../hooks";
import { cn } from "../lib/utils";
import { extractReading, playVoice, readSentence, stopVoice } from "../utils";

const save = (key: string, value: string) => {
  localStorage.setItem(key, value);
  window.dispatchEvent(new Event("storage"));
};

const VoiceSettings = () => {
  const { voices, lang, preferredVoice } = useLanguage();
  const { voiceId, rate } = useVoice();
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [failedId, setFailedId] = useState<string | null>(null);

  useEffect(() => stopVoice, []);

  if (!voices) return null;

  const options = [
    ...voices.options,
    { id: BROWSER_VOICE, name: "기기 기본 음성", image: undefined },
  ];

  const handlePreview = async (id: string) => {
    setPlayingId(id);
    setFailedId(null);
    try {
      await (id === BROWSER_VOICE
        ? readSentence(
            extractReading(voices.sample),
            lang,
            preferredVoice,
            rate
          )
        : playVoice(getVoiceUrl(voices.baseUrl, id, voices.sample), rate));
    } catch {
      setFailedId(id);
    } finally {
      // 그사이 다른 목소리를 눌렀으면 그쪽 표시를 지우지 않는다
      setPlayingId((playing) => (playing === id ? null : playing));
    }
  };

  return (
    <>
      <fieldset>
        <legend className="mb-2 font-semibold">예문 음성</legend>
        {options.map(({ id, name, image }) => (
          <div key={id} className="flex items-center border-t">
            <label
              className={cn(
                "flex min-h-14 flex-1 cursor-pointer items-center gap-3 rounded-md has-[:focus-visible]:outline has-[:focus-visible]:outline-2",
                voiceId === id && "font-semibold"
              )}
            >
              <input
                type="radio"
                name="voice"
                className="ml-1 size-4 accent-foreground"
                checked={voiceId === id}
                onChange={() => save(VOICE_KEY, id)}
              />
              {image ? (
                <img
                  src={image}
                  alt=""
                  width={44}
                  height={44}
                  className="size-11 rounded-full bg-muted"
                />
              ) : (
                <span className="grid size-11 place-items-center rounded-full bg-muted">
                  <Smartphone aria-hidden className="size-5" />
                </span>
              )}
              <span>
                <span lang={image && lang}>{name}</span>
                {failedId === id && (
                  <span
                    role="alert"
                    className="block text-sm font-normal text-destructive"
                  >
                    재생하지 못했어요
                  </span>
                )}
              </span>
            </label>
            <button
              type="button"
              aria-label={`${name} 미리 듣기`}
              disabled={playingId === id}
              onClick={() => handlePreview(id)}
              className={cn(
                "grid size-11 shrink-0 place-items-center rounded-full hover:bg-muted",
                playingId === id && "bg-foreground text-background hover:bg-foreground"
              )}
            >
              <Volume2 aria-hidden className="size-5" />
            </button>
          </div>
        ))}
        <p className="mt-2 text-sm text-muted-foreground">
          음성: {voices.options.map(({ credit }) => credit).join(", ")}
        </p>
      </fieldset>

      <fieldset>
        <legend className="mb-2 font-semibold">읽는 속도</legend>
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1">
          {VOICE_RATES.map((value) => (
            <label
              key={value}
              className={cn(
                "flex min-h-11 cursor-pointer items-center justify-center rounded-md text-sm has-[:focus-visible]:outline has-[:focus-visible]:outline-2",
                rate === value && "bg-card font-semibold shadow-sm"
              )}
            >
              <input
                type="radio"
                name="voiceRate"
                className="sr-only"
                checked={rate === value}
                onChange={() => save(VOICE_RATE_KEY, String(value))}
              />
              {value}배
            </label>
          ))}
        </div>
      </fieldset>
    </>
  );
};

export default VoiceSettings;
