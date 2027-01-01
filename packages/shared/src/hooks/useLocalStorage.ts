import { useSyncExternalStore } from "react";

const subscribe = (callback: () => void) => {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
};

/** 저장된 문자열을 그대로 돌려준다. 문자열이라 값이 같으면 다시 렌더링하지 않는다 */
export const useLocalStorage = (key: string) =>
  useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(key),
    // 서버는 저장된 값을 모르므로 빈 상태로 그리고, 브라우저에서 채운다
    () => null
  );

export const setLocalStorage = (key: string, value: unknown) => {
  localStorage.setItem(key, JSON.stringify(value));
  // storage 이벤트는 다른 탭에만 발생하므로 이 탭에도 알린다
  window.dispatchEvent(new Event("storage"));
};

export const parseJson = (text: string | null): unknown => {
  try {
    return text === null ? null : JSON.parse(text);
  } catch {
    return null;
  }
};
