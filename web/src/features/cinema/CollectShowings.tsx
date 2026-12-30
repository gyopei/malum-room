import { CollectButton } from "../../components/CollectButton";
import { useRoomHost } from "../../host/room-host";
import { useCollectShowings } from "./use-showings";

/** 上映を集めてくるボタンと、始められたかどうか。集まったかどうかは、館ごとに別のところへ出る。 */
export function CollectShowings({ isCollecting }: { isCollecting: boolean }) {
  const words = useRoomHost().contents.words.cinema;
  const { mutate, data, isPending, isError } = useCollectShowings();
  const isRunning = isPending || isCollecting;
  return (
    <div className="mt-4">
      <CollectButton
        isRunning={isRunning}
        running={words.running}
        onCollect={() => {
          mutate({});
        }}
      />
      {isRunning && (
        <p role="status" className="text-ink-dim mt-2 text-sm">
          {words.runningNote}
        </p>
      )}
      {!isPending && (isError || data?.started === false) && (
        <p role="alert" className="text-danger mt-2 text-sm">
          {words.notStarted}
        </p>
      )}
    </div>
  );
}
