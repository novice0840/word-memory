import { Button } from "./ui";
import {
  Dialog as DialogPrimitive,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./ui";

interface DialogProps {
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirmClick: () => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const Dialog = ({
  title,
  description,
  confirmLabel = "확인",
  destructive = false,
  onConfirmClick,
  open,
  onOpenChange,
}: DialogProps) => {
  return (
    <DialogPrimitive open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-80 rounded-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2">
          {destructive && (
            <DialogClose asChild>
              <Button type="button" variant="secondary" className="flex-1">
                취소
              </Button>
            </DialogClose>
          )}
          <DialogClose asChild>
            <Button
              onClick={onConfirmClick}
              type="button"
              variant={destructive ? "destructive" : "default"}
              className="flex-1"
            >
              {confirmLabel}
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </DialogPrimitive>
  );
};
export default Dialog;
