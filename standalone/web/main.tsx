import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "../../web/src/app/App";
import { Widget } from "../../web/src/app/Widget";
import { contents } from "./contents";
import { httpActions } from "./http-actions";

const root = document.getElementById("root");
if (!root) throw new Error("index.html に #root が無い");

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // 画面を行き来するたびには取り直さない
      staleTime: 30 * 1000,
      // 相手は同じ端末にいるので、つながらなければ待たせずに伝える。もう一度試すボタンは画面にある
      retry: false,
    },
  },
});

const host = { actions: httpActions, contents };

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      {location.pathname === "/widget" ? (
        <Widget host={host} />
      ) : (
        <App host={host} />
      )}
    </QueryClientProvider>
  </StrictMode>,
);
