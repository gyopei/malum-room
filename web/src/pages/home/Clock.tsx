import { japanTime } from "../../components/japan-time";
import { useNow } from "../../components/use-now";

export function Clock() {
  const { time, seconds, day } = japanTime(useNow());
  return (
    <>
      <p className="font-display text-6xl leading-none tracking-wide tabular-nums">
        {time}
        <span className="text-ink-on-room ml-1 text-2xl"> {seconds}</span>
      </p>
      <p className="mt-2 font-medium">{day}</p>
    </>
  );
}
