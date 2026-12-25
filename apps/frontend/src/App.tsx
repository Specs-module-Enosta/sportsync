import { Suspense, useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { allRoutes } from "./pages/registry";
import ScreenIndex from "./pages/ScreenIndex";
import NotFound from "./pages/NotFound";
import OwnerGuard from "./pages/partner/OwnerGuard";
import { APP_NAME } from "./config.js";

function TitleSync() {
  const { pathname } = useLocation();
  useEffect(() => {
    const match = allRoutes.find((r) => r.path === pathname);
    document.title = match ? `${match.title} · ${APP_NAME}` : APP_NAME;
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function PageFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center text-caption text-subtext-color">
      Đang tải…
    </div>
  );
}

export default function App() {
  return (
    <>
      <TitleSync />
      <Suspense fallback={<PageFallback />}>
        <Routes>
          {allRoutes.map(({ path, Component }) => (
            <Route key={path} path={path} element={
              path.startsWith("/doi-tac/") ? <OwnerGuard><Component /></OwnerGuard> : <Component />
            } />
          ))}
          <Route path="/screens" element={<ScreenIndex />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </>
  );
}
