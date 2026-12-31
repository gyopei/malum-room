import { LineIcon } from "./LineIcon";

interface Props {
  isRunning: boolean;
  /** 集めている間、ボタンの中に出す文 */
  running: string;
  onCollect: () => void;
}

/** 外から集めてくるボタン。集めている間は押せない。 */
export function CollectButton({ isRunning, running, onCollect }: Props) {
  return (
    <button
      type="button"
      disabled={isRunning}
      onClick={onCollect}
      className="bg-ink inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-bold text-black transition-opacity hover:opacity-85 disabled:opacity-40"
    >
      <LineIcon
        path="M20 12a8 8 0 1 1-2.34-5.66M20 3v4h-4"
        className={`size-4 ${isRunning ? "motion-safe:animate-spin" : ""}`}
      />
      {isRunning ? running : "集めてくる"}
    </button>
  );
}
