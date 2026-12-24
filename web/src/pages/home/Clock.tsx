import { useEffect, useState } from "react";
import { japanTime } from "../../components/japan-time";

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

function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => {
      clearInterval(timer);
    };
  }, []);
  return now;
}
