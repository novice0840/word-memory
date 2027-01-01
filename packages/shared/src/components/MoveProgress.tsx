import { useEffect, useState } from "react";
import { useDialog } from "../context/DialogContext";
import { useLanguage } from "../context/LanguageContext";
import { createMoveUrl, importProgress, readMovedProgress } from "../sync";

/** 예전 주소에서는 새 주소로 안내하고, 새 주소에서는 넘어온 진도를 합친다 */
const MoveProgress = () => {
  const { levels, moved } = useLanguage();
  const { open } = useDialog();
  const [isOldSite, setIsOldSite] = useState(false);

  useEffect(() => {
    setIsOldSite(location.origin === moved?.from);

    const progress = readMovedProgress(location.hash, levels);
    if (!progress) return;
    history.replaceState(history.state, "", location.pathname);
    const count = progress.reduce((sum, p) => sum + p.progress.memoryList.length, 0);
    open({
      title: "예전 주소의 진도를 가져올까요?",
      description: `외운 단어 ${count.toLocaleString()}개를 이 주소의 진도에 더해요. 여기서 외운 단어는 그대로 남아요.`,
      confirmLabel: "가져오기",
      onConfirmClick: () => importProgress(progress),
    });
    // 처음 열 때 한 번만 확인한다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!isOldSite || !moved) return null;
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 bg-foreground px-5 py-3 text-background">
      <p>주소가 바뀌었어요. 새 주소에서 로그인하고 이어서 외울 수 있어요.</p>
      <button
        type="button"
        className="min-h-11 font-semibold underline underline-offset-4"
        onClick={() => (location.href = createMoveUrl(moved.to, levels))}
      >
        진도를 가지고 새 주소로 이동
      </button>
    </div>
  );
};

export default MoveProgress;
