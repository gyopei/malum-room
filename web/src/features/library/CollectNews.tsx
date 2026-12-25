import type { CollectStatus } from "../../../../contract/library";
import { japanTime } from "../../components/japan-time";
import { LineIcon } from "../../components/LineIcon";
import { useRoomHost } from "../../host/room-host";
import { QuietButton } from "./QuietButton";
import { useCollectNews } from "./use-library";

interface Props {
  status: CollectStatus;
  onOpenProfile: () => void;
}

/** 記事を集めてくるボタンと、その様子。どんな記事を集めるかも、ここから書きにいける。 */
export function CollectNews({ status, onOpenProfile }: Props) {
  const words = useRoomHost().contents.words.collecting;
  const { mutate, data, isPending, isError } = useCollectNews();
  const isRunning = isPending || status.running;
  const isNotStarted = isError || (data && !data.started && !data.capped);
  const problem = isNotStarted
    ? words.notStarted
    : status.error && words.failed;

  return (
    <>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={isRunning}
          onClick={() => {
            mutate({});
          }}
          className="bg-ink inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-bold text-black transition-opacity hover:opacity-85 disabled:opacity-40"
        >
          <LineIcon
            path="M20 12a8 8 0 1 1-2.34-5.66M20 3v4h-4"
            className={`size-4 ${isRunning ? "motion-safe:animate-spin" : ""}`}
          />
          {isRunning ? words.running : "集めてくる"}
        </button>
        <QuietButton onClick={onOpenProfile}>
          <LineIcon
            path="M4 8h9M17 8h3M4 16h3M11 16h9M15 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4M9 14a2 2 0 1 0 0 4 2 2 0 0 0 0-4"
            className="size-4"
          />
          関心プロファイル
        </QuietButton>
      </div>
      {isRunning ? (
        <Note>{words.runningNote}</Note>
      ) : (
        <>
          {status.asOf && !status.error && (
            <p className="font-display text-ink-dim mt-2 text-xs">
              {writtenTime(status.asOf)} に収集
            </p>
          )}
          {data?.capped && <Note>{words.capped}</Note>}
          {problem && (
            <p role="alert" className="text-danger mt-2 text-sm">
              {problem}
            </p>
          )}
        </>
      )}
    </>
  );
}

function Note({ children }: { children: string }) {
  return (
    <p role="status" className="text-ink-dim mt-2 text-sm">
      {children}
    </p>
  );
}

function writtenTime(iso: string): string {
  const { date, time } = japanTime(new Date(iso));
  return `${date} ${time}`;
}
