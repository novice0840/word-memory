export const readSentence = (
  text: string,
  lang: string,
  preferredVoice: string,
  rate = 1
): Promise<void> => {
  if (!window.speechSynthesis) {
    return Promise.reject(new Error("음성 합성이 지원되지 않습니다."));
  }

  const normalize = (name: string) => name.normalize().replace(/\s+/g, "");

  return new Promise((resolve, reject) => {
    const speakText = () => {
      window.speechSynthesis.onvoiceschanged = null;
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang;
      utterance.rate = rate;
      utterance.onend = () => resolve();
      utterance.onerror = (event) => reject(event);

      const voice = window.speechSynthesis
        .getVoices()
        .find(({ name }) => normalize(name) === normalize(preferredVoice));
      if (voice) utterance.voice = voice;

      window.speechSynthesis.speak(utterance);
    };

    if (window.speechSynthesis.getVoices().length === 0) {
      window.speechSynthesis.onvoiceschanged = speakText;
    } else {
      speakText();
    }
  });
};
