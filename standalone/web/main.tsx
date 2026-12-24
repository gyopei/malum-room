import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "../../web/src/app/App";
import { contents } from "./contents";
import { httpActions } from "./http-actions";

const root = document.getElementById("root");
if (!root) throw new Error("index.html に #root が無い");

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={new QueryClient()}>
      <App host={{ actions: httpActions, contents }} />
    </QueryClientProvider>
  </StrictMode>,
);
