import { useRoomHost } from "../../host/room-host";

interface Props {
  line: string;
  /** つつかれた回数。増えるたびに、絵が少し動く */
  pokes: number;
  onPoke: () => void;
}

export function Character({ line, pokes, onPoke }: Props) {
  const { name, picture } = useRoomHost().contents.character;
  return (
    <div className="relative aspect-square w-[min(88vw,440px,100cqh)]">
      <p
        role="status"
        className="font-display absolute top-0 right-0 z-10 max-w-[78vw]"
      >
        <span
          key={line}
          className="bg-ink motion-safe:animate-bubble block rounded-2xl rounded-br-sm px-4 py-2 text-lg leading-snug whitespace-pre-wrap text-black shadow-xl shadow-black/50"
        >
          {line}
        </span>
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
