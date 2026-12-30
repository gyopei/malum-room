import { useState } from "react";
import { RoomHostProvider, type RoomHost } from "../host/room-host";
import { CinemaPage } from "../pages/cinema/CinemaPage";
import { HomePage } from "../pages/home/HomePage";
import { LibraryPage } from "../pages/library/LibraryPage";
import "./theme.css";

/** 部屋の画面。TanStack Query の QueryClientProvider の中に置く。 */
export function App({ host }: { host: RoomHost }) {
  const [place, setPlace] = useState<"home" | "library" | "cinema">("home");
  const goHome = () => {
    setPlace("home");
  };

  return (
    <RoomHostProvider host={host}>
      {/* 動かす場所のページにも、色や書体が付いていることがある。引き継がないように、ここで決める */}
      <div className="bg-dots text-ink font-body h-[calc(100dvh-var(--room-inset-top)-var(--room-inset-bottom))] scheme-dark">
        {place === "home" && <HomePage onEnter={setPlace} />}
        {place === "library" && <LibraryPage onLeave={goHome} />}
        {place === "cinema" && <CinemaPage onLeave={goHome} />}
      </div>
    </RoomHostProvider>
  );
}
