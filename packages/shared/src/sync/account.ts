import { useSyncExternalStore } from "react";
import { LAST_WORD_KEY } from "../constants";
import type { LanguageContextValue } from "../context/LanguageContext";
import { setLocalStorage } from "../hooks/useLocalStorage";
import { getWordText } from "../utils/word";
import {
  applyResponse,
  createRequest,
  linkUser,
  readProgress,
  readSyncState,
  unlinkUser,
  type SyncResponse,
} from "./state";

/** 주소가 없으면 회원 기능을 숨긴다 */
const API_URL = process.env.NEXT_PUBLIC_API_URL;
/** 연달아 외울 때마다 보내지 않고, 잠시 멈추면 모아서 보낸다 */
const SEND_DELAY = 2000;
/** 페이지를 떠나면서 보낼 수 있는 크기에는 한도(64KB)가 있다 */
const KEEPALIVE_LIMIT = 60_000;

/** unknown: 아직 확인하지 못함 (연결 전이거나 회원 기능을 쓰지 않음) */
type Account = "unknown" | "guest" | "member";

let account: Account = "unknown";
const listeners = new Set<() => void>();
const setAccount = (next: Account) => {
  account = next;
  listeners.forEach((listener) => listener());
};

export const useAccount = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => account,
    () => "unknown" as const
  );

const request = (path: string, init?: RequestInit) =>
  fetch(API_URL + path, { credentials: "include", ...init });

export const login = () => {
  location.href = `${API_URL}/auth/google?origin=${encodeURIComponent(location.origin)}`;
};

/** 기기의 진도와 아직 보내지 못한 변경은 남겨 두고, 다시 로그인하면 이어서 보낸다 */
export const logout = async () => {
  const response = await request("/auth/logout", { method: "POST" });
  if (!response.ok) throw new Error("로그아웃하지 못했습니다.");
  setAccount("guest");
};

export const deleteAccount = async () => {
  const response = await request("/me", { method: "DELETE" });
  if (!response.ok) throw new Error("탈퇴하지 못했습니다.");
  unlinkUser();
  setAccount("guest");
};

/** 앱이 떠 있는 동안 서버와 진도를 맞춘다. 정리 함수를 돌려준다 */
export const startSync = ({ language, levels, load }: LanguageContextValue) => {
  if (!API_URL || !language) return;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const syncOnce = async () => {
    if (account !== "member") {
      const response = await request("/me");
      if (!response.ok) return;
      const { userId } = (await response.json()) as { userId: string | null };
      if (!userId) return setAccount("guest");
      linkUser(userId, levels);
      setAccount("member");
    }

    const sent = readSyncState();
    if (!sent) return;
    const body = JSON.stringify({ language, ...createRequest(sent) });
    const response = await request("/progress/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: body.length < KEEPALIVE_LIMIT,
    });
    if (response.status === 401) return setAccount("guest");
    if (!response.ok) return;

    const level = applyResponse(sent, (await response.json()) as SyncResponse, levels);
    if (!level) return;
    // 메인 화면의 '이어서 외우기'도 다른 기기에서 보던 단어로 바꾼다
    const words = await load(level.id);
    const { curIndex } = readProgress(level);
    setLocalStorage(LAST_WORD_KEY, {
      level: level.id,
      index: curIndex,
      text: getWordText(words[curIndex - 1]),
    });
  };

  const sync = () => {
    clearTimeout(timer);
    // 탭을 여러 개 열어도 한 번에 하나만 보낸다. 실패한 변경은 남아 있어서 다음에 다시 보낸다
    navigator.locks.request("sync", syncOnce).catch(() => {});
  };
  const syncLater = () => {
    const state = readSyncState();
    const hasChanges =
      state &&
      Object.keys(state.words).length + Object.keys(state.positions).length > 0;
    if (account !== "member" || !hasChanges) return;
    clearTimeout(timer);
    timer = setTimeout(sync, SEND_DELAY);
  };

  sync();
  // 진도가 바뀌면 storage 이벤트가 온다. 화면을 떠날 때와 돌아올 때, 다시 연결됐을 때도 맞춘다
  window.addEventListener("storage", syncLater);
  window.addEventListener("online", sync);
  document.addEventListener("visibilitychange", sync);
  return () => {
    clearTimeout(timer);
    window.removeEventListener("storage", syncLater);
    window.removeEventListener("online", sync);
    document.removeEventListener("visibilitychange", sync);
  };
};
