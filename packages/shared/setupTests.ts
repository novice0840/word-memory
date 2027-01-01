import "@testing-library/jest-dom/vitest";

// jsdom에는 matchMedia가 없다
window.matchMedia ??= (query: string) =>
  ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }) as unknown as MediaQueryList;

// Node 25부터 있는 전역 localStorage가 jsdom의 것을 가려 undefined가 된다
if (!globalThis.localStorage) {
  const store = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, String(value)),
    removeItem: (key: string) => store.delete(key),
    clear: () => store.clear(),
  });
}
