import { useState } from "react";
import { RoomHostProvider, type RoomHost } from "../host/room-host";
import { HomePage } from "../pages/home/HomePage";
import { LibraryPage } from "../pages/library/LibraryPage";
import "./theme.css";

/** お部屋の画面。TanStack Query の QueryClientProvider の中に置く。 */
export function App({ host }: { host: RoomHost }) {
  const [place, setPlace] = useState<"home" | "library">("home");

  return (
    <RoomHostProvider host={host}>
      {/* 動かす場所のページにも、色や書体が付いていることがある。引き継がないように、ここで決める */}
      <div className="bg-dots text-ink font-body h-[calc(100dvh-var(--room-inset-top)-var(--room-inset-bottom))] scheme-dark">
        {place === "home" ? (
          <HomePage
            onEnterLibrary={() => {
              setPlace("library");
            }}
          />
        ) : (
          <LibraryPage
            onLeave={() => {
              setPlace("home");
            }}
          />
        )}
      </div>
    </RoomHostProvider>
  );
}
