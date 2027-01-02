import { Monitor, Moon, Settings as SettingsIcon, Sun } from "lucide-react";
import { useDialog } from "../context/DialogContext";
import { useLanguage } from "../context/LanguageContext";
import { useLocalStorage } from "../hooks";
import { cn } from "../lib/utils";
import { readProgress, saveProgress, useAccount } from "../sync";
import type { LevelSummary } from "../types";
import { parseTheme, setTheme, THEME_KEY } from "../utils";
import Account from "./Account";
import VoiceSettings from "./VoiceSettings";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui";

const THEMES = [
  { value: "system", label: "시스템", Icon: Monitor },
  { value: "light", label: "밝게", Icon: Sun },
  { value: "dark", label: "어둡게", Icon: Moon },
] as const;

const Settings = () => {
  const { levels, voices } = useLanguage();
  const { open } = useDialog();
  const account = useAccount();
  const theme = parseTheme(useLocalStorage(THEME_KEY));

  const handleReset = (level: LevelSummary) => {
    const count = readProgress(level).memoryList.length;
    open({
      title: `${level.id} 진도를 초기화할까요?`,
      description: `외운 단어 ${count.toLocaleString()}개의 기록이 ${account === "member" ? "모든 기기에서 " : ""}지워지고, 되돌릴 수 없어요.`,
      confirmLabel: "초기화",
      destructive: true,
      onConfirmClick: () =>
        saveProgress(level, { memoryList: [], curIndex: 1 }),
    });
  };

  return (
    <Dialog>
      <DialogTrigger
        aria-label="설정"
        className="-mr-2.5 grid size-11 place-items-center rounded-full hover:bg-muted"
      >
        <SettingsIcon aria-hidden className="size-6" />
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-lg">
        <DialogHeader className="text-left">
          <DialogTitle>설정</DialogTitle>
          <DialogDescription>
            {voices ? "화면 밝기와 음성은" : "화면 밝기는"} 이 기기에만 적용돼요.
          </DialogDescription>
        </DialogHeader>

        <Account />

        <fieldset>
          <legend className="mb-2 font-semibold">화면 밝기</legend>
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1">
            {THEMES.map(({ value, label, Icon }) => (
              <label
                key={value}
                className={cn(
                  "flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-md text-sm has-[:focus-visible]:outline has-[:focus-visible]:outline-2",
                  theme === value && "bg-card font-semibold shadow-sm"
                )}
              >
                <input
                  type="radio"
                  name="theme"
                  className="sr-only"
                  checked={theme === value}
                  onChange={() => setTheme(value)}
                />
                <Icon aria-hidden className="size-4" />
                {label}
              </label>
            ))}
          </div>
        </fieldset>

        <VoiceSettings />

        <section>
          <h3 className="mb-1 font-semibold">진도 초기화</h3>
          <ul>
            {levels.map((level) => (
              <li
                key={level.id}
                className="flex items-center justify-between border-t py-1.5"
              >
                <span>{level.id}</span>
                <Button
                  variant="ghost"
                  className="text-destructive hover:text-destructive"
                  aria-label={`${level.id} 초기화`}
                  onClick={() => handleReset(level)}
                >
                  초기화
                </Button>
              </li>
            ))}
          </ul>
        </section>
      </DialogContent>
    </Dialog>
  );
};

export default Settings;
