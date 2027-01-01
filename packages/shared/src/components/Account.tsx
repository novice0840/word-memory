import { useState } from "react";
import { useDialog } from "../context/DialogContext";
import { deleteAccount, login, logout, useAccount } from "../sync";
import { Button } from "./ui";

/** 설정 안의 계정 영역. 서버에 연결되지 않으면 보이지 않는다 */
const Account = () => {
  const account = useAccount();
  const { open } = useDialog();
  const [error, setError] = useState("");

  if (account === "unknown") return null;

  const run = (action: () => Promise<void>, message: string) => {
    setError("");
    action().catch(() => setError(message));
  };

  const handleDelete = () =>
    open({
      title: "회원에서 탈퇴할까요?",
      description:
        "서버에 저장된 진도가 모두 지워지고, 되돌릴 수 없어요. 이 기기의 진도는 남아요.",
      confirmLabel: "탈퇴",
      destructive: true,
      onConfirmClick: () =>
        run(deleteAccount, "탈퇴하지 못했어요. 잠시 후 다시 시도해 주세요."),
    });

  return (
    <section>
      <h3 className="mb-1 font-semibold">기기 간 이어서 외우기</h3>
      {account === "guest" ? (
        <>
          <p className="mb-3 text-sm text-muted-foreground">
            로그인하면 휴대폰과 PC에서 같은 진도로 외울 수 있어요. 이 기기의
            진도도 그대로 옮겨져요.
          </p>
          <Button variant="outline" className="h-11 w-full" onClick={login}>
            Google로 로그인
          </Button>
        </>
      ) : (
        <>
          <p className="mb-2 text-sm text-muted-foreground">
            로그인했어요. 진도가 자동으로 저장돼요.
          </p>
          <div className="-mx-4 flex">
            <Button
              variant="ghost"
              onClick={() =>
                run(logout, "로그아웃하지 못했어요. 잠시 후 다시 시도해 주세요.")
              }
            >
              로그아웃
            </Button>
            <Button
              variant="ghost"
              className="text-destructive hover:text-destructive"
              onClick={handleDelete}
            >
              회원 탈퇴
            </Button>
          </div>
        </>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      )}
      <a
        href="/privacy"
        className="mt-3 inline-block text-sm text-muted-foreground underline underline-offset-4"
      >
        개인정보 처리방침
      </a>
    </section>
  );
};

export default Account;
