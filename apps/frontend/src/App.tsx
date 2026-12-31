import { Suspense, useEffect, useState } from "react";
import { Link, Route, Routes, useLocation } from "react-router-dom";
import { allRoutes } from "./pages/registry";
import ScreenIndex from "./pages/ScreenIndex";
import NotFound from "./pages/NotFound";
import OwnerGuard from "./pages/partner/OwnerGuard";
import VenueSetupGuard from "./pages/partner/VenueSetupGuard";
import AdminGuard from "./pages/admin/AdminGuard";
import CreateTeamGuard from "./pages/public/CreateTeamGuard";
import { APP_NAME } from "./config.js";
import { getPublicSettings, type PublicSettings } from "./lib/public-settings-api";
import { BrandLogo } from "./ui/components/BrandLogo";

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
  const phoneNumber = settings?.supportPhone?.replace(/[^\d+]/g, "");
  const hasSupportContact = Boolean(settings?.supportEmail || phoneNumber);
  return (
    <footer className="w-full border-t border-neutral-border bg-white text-body text-neutral-700">
      <div className={`mx-auto grid w-full max-w-[1280px] gap-10 px-8 py-12 mobile:gap-8 mobile:px-4 mobile:py-9 ${
        hasSupportContact
          ? "md:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))]"
          : "md:grid-cols-[minmax(0,2fr)_repeat(2,minmax(0,1fr))]"
      }`}>
        <div className="flex min-w-0 flex-col items-start gap-4">
          <Link to="/" aria-label="Về trang chủ SportSync" className="rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
            <BrandLogo />
          </Link>
          <p className="max-w-xs text-body text-neutral-600">
            Kết nối người chơi, tìm đội và tìm sân thể thao tại Đà Nẵng.
          </p>
        </div>
        <nav aria-label="Khám phá" className="flex flex-col items-start gap-3">
          <h2 className="text-body-bold font-body-bold text-neutral-900">Khám phá</h2>
          <Link className="hover:text-brand-700 hover:underline" to="/kham-pha-doi-khach">Tìm đội</Link>
          <Link className="hover:text-brand-700 hover:underline" to="/san-doi-tac">Tìm sân</Link>
          <Link className="hover:text-brand-700 hover:underline" to="/ban-do-san-khach">Bản đồ sân</Link>
          <Link className="hover:text-brand-700 hover:underline" to="/tim-nguoi-gap-sos-khach">Tìm người gấp SOS</Link>
        </nav>
        <nav aria-label="Thông tin pháp lý" className="flex flex-col items-start gap-3">
          <h2 className="text-body-bold font-body-bold text-neutral-900">Thông tin</h2>
          <Link className="hover:text-brand-700 hover:underline" to="/dieu-khoan-su-dung">Điều khoản sử dụng</Link>
          <Link className="hover:text-brand-700 hover:underline" to="/chinh-sach-bao-mat">Chính sách bảo mật</Link>
          {settings?.cancellationPolicy && (
            <a className="hover:text-brand-700 hover:underline" href="#chinh-sach-huy">Hủy và hoàn tiền</a>
          )}
        </nav>
        {hasSupportContact && (
          <div className="flex min-w-0 flex-col items-start gap-3">
            <h2 className="text-body-bold font-body-bold text-neutral-900">Hỗ trợ</h2>
            {settings?.supportEmail && (
              <a className="break-all hover:text-brand-700 hover:underline" href={`mailto:${settings.supportEmail}`}>{settings.supportEmail}</a>
            )}
            {settings?.supportPhone && phoneNumber && (
              <a className="hover:text-brand-700 hover:underline" href={`tel:${phoneNumber}`}>{settings.supportPhone}</a>
            )}
          </div>
        )}
      </div>
      {settings?.cancellationPolicy && (
        <div id="chinh-sach-huy" className="mx-auto w-full max-w-[1280px] px-8 pb-8 mobile:px-4">
          <details className="rounded-xl border border-neutral-border bg-neutral-50 p-4">
            <summary className="cursor-pointer font-semibold text-neutral-900">Chính sách hủy và hoàn tiền</summary>
            <p className="mt-3 whitespace-pre-line text-caption text-neutral-700">{settings.cancellationPolicy}</p>
          </details>
        </div>
      )}
      <div className="border-t border-neutral-border">
        <div className="mx-auto flex w-full max-w-[1280px] flex-wrap items-center justify-between gap-2 px-8 py-5 text-caption text-neutral-600 mobile:px-4">
          <span>© {new Date().getFullYear()} {settings?.systemName || APP_NAME}. Bảo lưu mọi quyền.</span>
          <span>Kết nối thể thao tại Đà Nẵng</span>
        </div>
      </div>
    </footer>
  );
}

export default function App() {
  const { pathname } = useLocation();
  const isAdminRoute = pathname === "/quan-tri" || pathname.startsWith("/quan-tri/");
  const isAuthFormRoute = pathname === "/dang-nhap" || pathname === "/dang-ky" ||
    pathname === "/quen-mat-khau" || pathname === "/dat-lai-mat-khau";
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
    <div className="flex min-h-screen flex-col">
      <TitleSync systemName={systemName} />
      {loaded && settings && <MaintenanceBanner settings={settings} />}
      <div className="flex w-full flex-1 flex-col">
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
      </div>
      {!isAdminRoute && !isAuthFormRoute && <SupportFooter settings={settings} />}
    </div>
  );
}
