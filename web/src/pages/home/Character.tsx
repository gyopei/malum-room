import type { ReactNode } from "react";
import { useRoomHost } from "../../host/room-host";

interface Props {
  /** 頭の右上に出す吹き出し */
  bubble: ReactNode;
  /** つつかれた回数。増えるたびに、絵が少し動く */
  pokes: number;
  onPoke: () => void;
}

export function Character({ bubble, pokes, onPoke }: Props) {
  const { name, picture } = useRoomHost().contents.character;
  return (
    <div className="relative aspect-square w-[min(88vw,440px,100cqh)]">
      <p role="status" className="absolute top-0 right-0 z-10 max-w-[78vw]">
        {bubble}
      </p>
      <button
        type="button"
        onClick={onPoke}
        aria-label={`${name}をつつく`}
        className="block size-full cursor-pointer"
      >
        <span
          key={pokes}
          className={`block size-full ${pokes > 0 ? "motion-safe:animate-poke" : ""}`}
        >
          <img
            src={picture.src}
            alt={picture.alt}
            draggable={false}
            className="motion-safe:animate-breathe size-full object-contain object-bottom drop-shadow-2xl [image-rendering:var(--room-image-rendering)]"
          />
        </span>
      </button>
    </div>
  );
}
