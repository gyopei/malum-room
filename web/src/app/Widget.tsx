import { RoomHostProvider, type RoomHost } from "../host/room-host";
import { WidgetPage } from "../pages/widget/WidgetPage";
import "./theme.css";

/** 端末のホーム画面などに置く、小さなお部屋。`App` と同じ所に、代わりに置く。 */
export function Widget({ host }: { host: RoomHost }) {
  return (
    <RoomHostProvider host={host}>
      <div className="text-ink font-body fixed inset-0 overflow-hidden rounded-(--room-widget-radius) scheme-dark">
        <WidgetPage />
      </div>
    </RoomHostProvider>
  );
}
