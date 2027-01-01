interface ProgressBarProps {
  value: number;
  total: number;
  label: string;
}

const ProgressBar = ({ value, total, label }: ProgressBarProps) => (
  <div
    role="progressbar"
    aria-label={label}
    aria-valuenow={value}
    aria-valuemin={0}
    aria-valuemax={total}
    className="h-2.5 overflow-hidden rounded-full bg-muted"
  >
    <div
      className="h-full rounded-full bg-level"
      // 한 단어만 외워도 눈에 보이도록 최소 너비를 둔다
      style={{ width: value ? `max(0.625rem, ${(value / total) * 100}%)` : 0 }}
    />
  </div>
);

export default ProgressBar;
