import type { ReactNode } from "react";
import type { WeatherKind } from "../../../../contract/weather";

const shapes: Record<WeatherKind, ReactNode> = {
  clear: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4" />
    </>
  ),
  "partly-cloudy": (
    <>
      <path d="M5.2 11.2a3.6 3.6 0 1 1 6.1-3.8M8 2v1.4M2 8h1.4M3.8 3.8l1 1M12.2 3.8l-1 1" />
      <path d="M9.5 20h7.7a3.3 3.3 0 0 0 .5-6.6 4.9 4.9 0 0 0-9.4-.6A3.6 3.6 0 0 0 9.5 20Z" />
    </>
  ),
  cloudy: (
    <path d="M7 18h10a4 4 0 0 0 .6-7.9 6 6 0 0 0-11.5-.8A4.4 4.4 0 0 0 7 18Z" />
  ),
  rain: (
    <>
      <path d="M7 14.5h10a4 4 0 0 0 .6-7.9A6 6 0 0 0 6.1 5.8 4.4 4.4 0 0 0 7 14.5Z" />
      <path d="m8.5 17.5-1 3M12.5 17.5l-1 3M16.5 17.5l-1 3" />
    </>
  ),
  snow: (
    <>
      <path d="M7 14.5h10a4 4 0 0 0 .6-7.9A6 6 0 0 0 6.1 5.8 4.4 4.4 0 0 0 7 14.5Z" />
      <path d="M8 18h.01M12 20.5h.01M16 18h.01" strokeWidth="2.6" />
    </>
  ),
};

interface Props {
  /** 天気が分からないときは、曇りの絵にする */
  kind: WeatherKind | undefined;
  className: string;
}

export function WeatherIcon({ kind = "cloudy", className }: Props) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {shapes[kind]}
    </svg>
  );
}
