import { StrictMode, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, Outlet, RouterProvider } from "react-router-dom";
import { DialogProvider, LanguageProvider } from "./context";
import { ErrorPage, HomePage, StudyPage } from "./pages";
import type { LanguageConfig } from "./types";
import { watchSystemTheme } from "./utils";

const Layout = () => {
  useEffect(watchSystemTheme, []);
  return (
    <DialogProvider>
      <Outlet />
    </DialogProvider>
  );
};

/** 언어별 앱은 설정만 넘기고, 화면은 모두 여기서 그린다 */
export const startApp = (language: LanguageConfig) => {
  const router = createBrowserRouter(
    [
      {
        element: <Layout />,
        errorElement: <ErrorPage />,
        children: [
          { path: "/", element: <HomePage /> },
          { path: "/words/:level", element: <StudyPage /> },
        ],
      },
    ],
    { future: { v7_relativeSplatPath: true } }
  );

  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <LanguageProvider value={language}>
        <RouterProvider router={router} future={{ v7_startTransition: true }} />
      </LanguageProvider>
    </StrictMode>
  );
};
