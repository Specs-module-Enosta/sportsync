import { Suspense, useEffect, useState } from "react";
import { Link, Route, Routes, useLocation } from "react-router-dom";
import { allRoutes } from "./pages/registry";
import ScreenIndex from "./pages/ScreenIndex";
import NotFound from "./pages/NotFound";
import OwnerGuard from "./pages/partner/OwnerGuard";
import VenueSetupGuard from "./pages/partner/VenueSetupGuard";
import AdminGuard from "./pages/admin/AdminGuard";
import CreateTeamGuard from "./pages/public/CreateTeamGuard";
import { ToastHost } from "./ui/components/Toast";
import { APP_NAME } from "./config.js";
import { getPublicSettings, type PublicSettings } from "./lib/public-settings-api";

function formatDateTime(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" });
}

function TitleSync({ systemName }: { systemName: string }) {
  const { pathname } = useLocation();
  useEffect(() => {
    const match = allRoutes.find((r) => r.path === pathname);
    document.title = match ? `${match.title} · ${systemName}` : systemName;
    window.scrollTo(0, 0);
  }, [pathname, systemName]);
  return null;
}

function PageFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center text-caption text-subtext-color">
      Đang tải…
    </div>
  );
}

function MaintenanceBanner({ settings }: { settings: PublicSettings }) {
  if (!settings.maintenanceActive) return null;
  const end = formatDateTime(settings.maintenanceEndAt);
  return (
    <div role="alert" className="w-full border-b border-warning-300 bg-warning-50 px-4 py-3 text-center text-body text-warning-900">
      <strong>{settings.maintenanceMessage || "Hệ thống đang bảo trì."}</strong>
      {end && <span> Dự kiến kết thúc: {end}.</span>}
      {(settings.supportEmail || settings.supportPhone) && (
        <span> Hỗ trợ: {[settings.supportEmail, settings.supportPhone].filter(Boolean).join(" · ")}.</span>
      )}
    </div>
  );
}

function SupportFooter({ settings }: { settings: PublicSettings | null }) {
  const contacts = [settings?.supportEmail, settings?.supportPhone].filter(Boolean);
  return (
    <footer className="w-full border-t border-neutral-border bg-white px-4 py-4 text-center text-caption text-neutral-600">
      <span>{settings?.systemName || APP_NAME}</span>
      <nav aria-label="Thông tin pháp lý" className="mt-2 flex justify-center gap-4">
        <Link to="/dieu-khoan-su-dung" className="underline">Điều khoản sử dụng</Link>
        <Link to="/chinh-sach-bao-mat" className="underline">Chính sách bảo mật</Link>
      </nav>
      {contacts.length > 0 && <span> · Hỗ trợ: {contacts.join(" · ")}</span>}
      {settings?.cancellationPolicy && (
        <details className="mx-auto mt-2 max-w-3xl text-left">
          <summary className="cursor-pointer text-center font-semibold text-neutral-700">Chính sách hủy &amp; hoàn tiền</summary>
          <p className="mt-2 whitespace-pre-line text-neutral-700">{settings.cancellationPolicy}</p>
        </details>
      )}
    </footer>
  );
}

export default function App() {
  const { pathname } = useLocation();
  const isAdminRoute = pathname === "/quan-tri" || pathname.startsWith("/quan-tri/");
  const [settings, setSettings] = useState<PublicSettings | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    getPublicSettings(controller.signal)
      .then((value) => { if (!controller.signal.aborted) setSettings(value); })
      .catch(() => { if (!controller.signal.aborted) setSettings(null); })
      .finally(() => { if (!controller.signal.aborted) setLoaded(true); });
    return () => controller.abort();
  }, []);

  const systemName = settings?.systemName || APP_NAME;

  return (
    <>
      <TitleSync systemName={systemName} />
      {loaded && settings && <MaintenanceBanner settings={settings} />}
      <Suspense fallback={<PageFallback />}>
        <Routes>
          {allRoutes.map(({ path, Component }) => (
            <Route key={path} path={path} element={
              path.startsWith("/doi-tac/") ? <OwnerGuard>{
                ["/doi-tac/san-bang-gia", "/doi-tac/lich-trong-bao-tri", "/doi-tac/them-san"].includes(path)
                  ? <VenueSetupGuard><Component /></VenueSetupGuard> : <Component />
              }</OwnerGuard>
                : path.startsWith("/quan-tri/") ? <AdminGuard><Component /></AdminGuard>
                  : path.startsWith("/tao-doi-") ? <CreateTeamGuard><Component /></CreateTeamGuard>
                    : <Component />
            } />
          ))}
          <Route path="/screens" element={<ScreenIndex />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      {!isAdminRoute && <SupportFooter settings={settings} />}
      <ToastHost />
    </>
  );
}
