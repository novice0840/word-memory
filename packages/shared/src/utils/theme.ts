export type Theme = "system" | "light" | "dark";

export const THEME_KEY = "theme";
const darkQuery = () => window.matchMedia("(prefers-color-scheme: dark)");

export const parseTheme = (stored: string | null): Theme =>
  stored === "light" || stored === "dark" ? stored : "system";

// 첫 화면이 번쩍이지 않도록 RootDocument에도 같은 판단이 한 번 들어 있다
const applyTheme = () => {
  const theme = parseTheme(localStorage.getItem(THEME_KEY));
  const isDark = theme === "dark" || (theme === "system" && darkQuery().matches);
  document.documentElement.classList.toggle("dark", isDark);
};

export const setTheme = (theme: Theme) => {
  localStorage.setItem(THEME_KEY, theme);
  window.dispatchEvent(new Event("storage"));
  applyTheme();
};

export const watchSystemTheme = () => {
  applyTheme();
  const query = darkQuery();
  query.addEventListener("change", applyTheme);
  return () => query.removeEventListener("change", applyTheme);
};
