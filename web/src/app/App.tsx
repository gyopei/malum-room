import { RoomHostProvider, type RoomHost } from "../host/room-host";
import { HomePage } from "../pages/home/HomePage";
import "./theme.css";

/** お部屋の画面。TanStack Query の QueryClientProvider の中に置く。 */
export function App({ host }: { host: RoomHost }) {
  return (
    <RoomHostProvider host={host}>
      {/* 動かす場所のページにも、色や書体が付いていることがある。引き継がないように、ここで決める */}
      <div className="bg-dots text-ink font-body scheme-dark">
        <HomePage />
      </div>
    </RoomHostProvider>
  );
}
