export type Theme = "system" | "light" | "dark";

const KEY = "theme";
const darkQuery = () => window.matchMedia("(prefers-color-scheme: dark)");

export const getTheme = (): Theme => {
  const stored = localStorage.getItem(KEY);
  return stored === "light" || stored === "dark" ? stored : "system";
};

// 첫 화면이 번쩍이지 않도록 index.html에도 같은 판단이 한 번 들어 있다
const applyTheme = () => {
  const theme = getTheme();
  const isDark = theme === "dark" || (theme === "system" && darkQuery().matches);
  document.documentElement.classList.toggle("dark", isDark);
};

export const setTheme = (theme: Theme) => {
  localStorage.setItem(KEY, theme);
  applyTheme();
};

export const watchSystemTheme = () => {
  applyTheme();
  const query = darkQuery();
  query.addEventListener("change", applyTheme);
  return () => query.removeEventListener("change", applyTheme);
};
