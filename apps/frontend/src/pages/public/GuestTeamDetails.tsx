"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Avatar } from "@/ui/components/Avatar";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";
import { AppHeader } from "@/ui/components/AppHeader";
import * as SubframeCore from "@subframe/core";
import { formatVnd } from "@/lib/courts-api";
import { validUuid } from "@/lib/matches-api";
import { getPublicTeam, type PublicTeamDetail } from "@/lib/public-discovery-api";
import {
  formatDeadline,
  formatVnDateTimeShort,
  formatVnLongDate,
  formatVnTimeRange,
  levelLabel,
  remainingDuration,
} from "@/lib/guest-format";

function StateFrame({ children }: { children: ReactNode }) {
  return (
    <div className="flex w-full flex-col items-start bg-neutral-50 min-h-full font-['Be_Vietnam_Pro']">
      <AppHeader mode="guest" />
      <main className="flex w-full max-w-[1200px] flex-col items-start gap-6 px-8 py-8 mx-auto mobile:px-4 mobile:py-5">
        {children}
      </main>
    </div>
  );
}

function GuestTeamDetail() {
  const navigate = useNavigate();
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const rawId = params.get("id") ?? params.get("matchId");
  const id = validUuid(rawId) ? rawId : null;

  const [team, setTeam] = useState<PublicTeamDetail | null>(null);
  const [loadedKey, setLoadedKey] = useState("");
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const [shareUrl, setShareUrl] = useState("");
  const [copied, setCopied] = useState(false);

  const requestKey = `${id ?? ""}|${revision}`;
  const loading = !!id && loadedKey !== requestKey;

  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();
    getPublicTeam(id, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setTeam(result);
        setError("");
        setShareUrl(`${window.location.origin}/chi-tiet-doi-khach?id=${encodeURIComponent(result.id)}`);
        setCopied(false);
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setTeam(null);
        setError(cause instanceof Error ? cause.message : "Không thể tải chi tiết đội.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadedKey(requestKey);
      });
    return () => controller.abort();
  }, [id, requestKey]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  async function copyShareLink() {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  if (!id) {
    return (
      <StateFrame>
        <div className="flex w-full flex-col items-start gap-4 rounded-lg border border-solid border-neutral-border bg-white px-6 py-8">
          <h1 className="w-full text-heading-2 font-heading-2 text-default-font">
            Chọn đội để xem chi tiết
          </h1>
          <p className="w-full text-body font-body text-neutral-600">
            Liên kết chi tiết đội cần mã đội hợp lệ. Hãy chọn một đội đang mở để xem thông tin.
          </p>
          <Button onClick={(e) => { e.stopPropagation(); navigate("/kham-pha-doi-khach"); }}>
            Khám phá đội đang mở
          </Button>
        </div>
      </StateFrame>
    );
  }

  if (loading) {
    return (
      <StateFrame>
        <p role="status" className="w-full rounded-lg border border-solid border-neutral-border bg-white px-6 py-8 text-body font-body text-neutral-600">
          Đang tải thông tin đội...
        </p>
      </StateFrame>
    );
  }

  if (error || !team) {
    return (
      <StateFrame>
        <div role="alert" className="flex w-full flex-col items-start gap-4 rounded-lg border border-solid border-error-200 bg-white px-6 py-8">
          <h1 className="w-full text-heading-2 font-heading-2 text-default-font">
            Không thể xem đội
          </h1>
          <p className="w-full text-body font-body text-error-700">
            {error || "Không tìm thấy đội hoặc đội đã đóng đăng ký."}
          </p>
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" onClick={(e) => { e.stopPropagation(); setRevision((value) => value + 1); }}>
              Thử lại
            </Button>
            <Button onClick={(e) => { e.stopPropagation(); navigate("/kham-pha-doi-khach"); }}>
              Khám phá đội đang mở
            </Button>
          </div>
        </div>
      </StateFrame>
    );
  }

  const spotsLeft = Math.max(0, team.maxPlayers - team.activePlayers);
  const missing = Math.max(0, team.courtPrice - team.collectedAmount);
  const percent = team.courtPrice > 0
    ? Math.min(100, Math.floor((team.collectedAmount / team.courtPrice) * 100))
    : 0;
  const sharePerPerson = team.maxPlayers > 0 ? Math.ceil(team.courtPrice / team.maxPlayers) : 0;
  const paidMembers = team.members.filter((member) => member.status === "PAID").length;
  const holdMembers = team.members.filter((member) => member.status === "HOLD").length;
  const hostLabel = team.hostName ? `${team.hostName} · Đội trưởng` : "Đội trưởng";
  const fundCode = team.id.slice(0, 8).toUpperCase();

  return (
    <div className="flex w-full flex-col items-start bg-neutral-50 min-h-full font-['Be_Vietnam_Pro']">
      <AppHeader mode="guest" />
      <main className="flex w-full max-w-[1200px] flex-col items-start gap-6 px-8 py-8 mx-auto mobile:px-4 mobile:py-5">
        <div className="flex w-full flex-wrap gap-3 items-stretch">
          <span className="text-caption font-caption text-neutral-600">
            Khám phá / {team.sportName} / Chi tiết đội
          </span>
          <span className="text-caption-bold font-caption-bold text-warning-800">
            {spotsLeft > 0 ? `Còn ${spotsLeft} chỗ trống` : "Đội đã đủ người"}
          </span>
        </div>
        <h1 className="w-full text-heading-1 font-heading-1 text-default-font mobile:text-heading-2 mobile:font-heading-2">
          {team.sportName} tại {team.venueName}
        </h1>
        <p className="w-full text-body font-body text-neutral-600">
          {formatVnLongDate(team.startsAt)} · {formatVnTimeRange(team.startsAt, team.endsAt)} ·{" "}
          {team.venueName}, {team.areaName}, {team.city}
        </p>
        <div
          className="w-full gap-6 grid grid-cols-[minmax(0,1fr)_360px] items-stretch mobile:grid-cols-1 mobile:items-stretch"
          data-layer-name="Match content"
        >
          <section className="flex min-w-[0px] flex-col items-start gap-5" data-layer-name="Match information">
            <section className="flex w-full flex-col items-start gap-4 rounded-lg border border-solid border-neutral-border bg-white px-6 py-6">
              <h2 className="w-full text-heading-3 font-heading-3 text-default-font">
                Thông tin đội
              </h2>
              <div className="flex w-full items-center gap-3">
                <Avatar size="large" image="" />
                <span className="text-body-bold font-body-bold text-default-font">
                  {hostLabel}
                </span>
              </div>
              <p className="w-full text-body font-body text-neutral-700">
                {team.sportName} · {levelLabel(team.minLevel, team.maxLevel)} · {team.maxPlayers} người tối đa
              </p>
              <p className="w-full text-body font-body text-neutral-700">
                Đội chưa có mô tả.
              </p>
              <div className="flex w-full flex-col items-start gap-2 rounded-md bg-warning-50 px-4 py-4">
                <span className="w-full text-body-bold font-body-bold text-warning-800">
                  {missing > 0 ? "Đang giữ chỗ tạm thời" : "Đã gom đủ quỹ chi phí sân"}
                </span>
                <p className="w-full text-caption font-caption text-warning-800">
                  {missing > 0
                    ? `Chưa đủ chi phí sân. Cần bổ sung ${formatVnd(missing)} để đủ ${formatVnd(team.courtPrice)} và sẵn sàng xác nhận với đối tác.`
                    : `Quỹ đã gom đủ ${formatVnd(team.courtPrice)} cho chi phí sân. Đội đã sẵn sàng ra sân.`}
                </p>
              </div>
            </section>
            <section className="flex w-full flex-col items-start gap-3 rounded-lg border border-solid border-neutral-border bg-white px-6 py-6">
              <h2 className="w-full text-heading-3 font-heading-3 text-default-font">
                Danh sách thành viên
              </h2>
              <p className="w-full text-caption font-caption text-neutral-600">
                {paidMembers} thành viên đã xác nhận · {holdMembers} đang giữ chỗ ({team.activePlayers}/{team.maxPlayers} chỗ).
                Chỉ xác nhận thành viên sau khi thanh toán thành công.
              </p>
              <div className="flex w-full flex-col items-start" data-layer-name="Member list">
                {team.members.length === 0 ? (
                  <p className="w-full py-3 text-caption font-caption text-neutral-600">
                    Chưa có thành viên nào đang giữ chỗ hoặc xác nhận.
                  </p>
                ) : (
                  team.members.map((member, index) => (
                    <div
                      key={`${member.displayName}-${index}`}
                      className="flex w-full flex-wrap items-center gap-3 border-b border-solid border-neutral-100 py-3"
                    >
                      <Avatar image="" />
                      <span className="text-body-bold font-body-bold text-default-font grow">
                        {member.displayName || "Thành viên"}
                      </span>
                      <span
                        className={`text-caption font-caption ${member.status === "PAID" ? "text-success-800" : "text-warning-800"}`}
                      >
                        {member.isHost
                          ? (member.status === "PAID" ? "Đội trưởng · Đã xác nhận" : "Đội trưởng · Chờ bổ sung")
                          : (member.status === "PAID"
                            ? `Đã xác nhận · Đã cọc ${formatVnd(team.depositAmount)}`
                            : "Đang giữ chỗ")}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </section>
            <section className="flex w-full flex-col items-start gap-3 rounded-lg border border-solid border-neutral-border bg-white px-6 py-6">
              <h2 className="w-full text-heading-3 font-heading-3 text-default-font">
                Lịch sử đóng góp
              </h2>
              <p className="w-full text-caption font-caption text-neutral-600">
                Quỹ đội #{fundCode} · Chỉ các giao dịch thành công được cộng vào quỹ. Không công khai thông tin ngân hàng.
              </p>
              <div className="flex w-full flex-col items-start" data-layer-name="Contribution list">
                {team.contributions.length === 0 ? (
                  <p className="w-full py-3 text-caption font-caption text-neutral-600">
                    Chưa có khoản đóng góp thành công nào.
                  </p>
                ) : (
                  team.contributions.map((contribution, index) => (
                    <div
                      key={`${contribution.paidAt}-${index}`}
                      className="flex w-full flex-wrap items-center gap-3 border-b border-solid border-neutral-100 py-3"
                    >
                      <Avatar image="" />
                      <div className="flex flex-col items-start grow">
                        <span className="w-full text-body-bold font-body-bold text-default-font">
                          {contribution.displayName || "Thành viên"}
                        </span>
                        <span className="w-full text-caption font-caption text-neutral-600">
                          {formatVnDateTimeShort(contribution.paidAt)} · Tiền cọc
                        </span>
                      </div>
                      <span className="text-body-bold font-body-bold text-default-font">
                        +{formatVnd(contribution.amount)}
                      </span>
                      <span className="text-caption font-caption text-success-800">
                        Thành công
                      </span>
                    </div>
                  ))
                )}
              </div>
            </section>
          </section>
          <aside className="flex min-w-[0px] flex-col items-start gap-5 mobile:order-first" data-layer-name="Match fund">
            <section className="flex w-full flex-col items-start gap-4 rounded-lg border border-solid border-brand-200 bg-white px-6 py-6">
              <h2 className="w-full text-heading-3 font-heading-3 text-default-font">
                Quỹ chung của đội
              </h2>
              <span className="w-full text-heading-2 font-heading-2 text-default-font">
                {formatVnd(team.collectedAmount)} / {formatVnd(team.courtPrice)}
              </span>
              <div className="flex h-2 w-full flex-none items-start rounded-full bg-neutral-100 shrink">
                <div
                  className="flex h-2 items-start rounded-full bg-brand-600"
                  style={{ width: `${percent}%` }}
                />
              </div>
              <p className="w-full text-body-bold font-body-bold text-warning-800">
                {missing > 0 ? `Còn thiếu ${formatVnd(missing)} · Đạt ${percent}%` : "Đã đủ quỹ · Đạt 100%"}
              </p>
              <p className="w-full text-body font-body text-neutral-700">
                Cọc tham gia: {formatVnd(team.depositAmount)}
              </p>
              <p className="w-full text-body font-body text-neutral-700">
                Dự kiến chia đều: {formatVnd(sharePerPerson)}/người
              </p>
              <div className="flex w-full flex-col items-start gap-1 rounded-md bg-warning-50 px-4 py-4">
                <span className="w-full text-caption font-caption text-warning-800">
                  Hạn hoàn thành: {formatDeadline(team.cutoffAt)}
                </span>
                <span className="w-full text-heading-3 font-heading-3 text-warning-800">
                  {remainingDuration(team.cutoffAt, now)}
                </span>
              </div>
              <p className="w-full text-caption font-caption text-neutral-600">
                {missing > 0
                  ? `Đội trưởng cần bổ sung ${formatVnd(missing)}. Khoản bổ sung được tính theo số dư còn thiếu tại thời điểm thanh toán.`
                  : "Đội đã gom đủ chi phí sân. Mọi khoản đóng góp vẫn được ghi nhận riêng biệt."}
              </p>
              <p className="w-full text-caption font-caption text-neutral-600">
                Mọi khoản đóng góp đều được ghi nhận riêng biệt. Tiền trong quỹ
                không thuộc quyền rút của đội trưởng.
              </p>
              <p className="w-full text-caption font-caption text-neutral-600">
                SportSync điều phối thanh toán qua đối tác thanh toán; đội
                trưởng không giữ tiền.
              </p>
            </section>
            <section className="flex w-full flex-col items-start gap-3 rounded-lg border border-solid border-neutral-border bg-white px-6 py-6">
              <h2 className="w-full text-heading-3 font-heading-3 text-default-font">
                Chính sách hoàn tiền
              </h2>
              <p className="w-full text-body font-body text-neutral-700">
                Khi toàn bộ đội bị hủy, mỗi thành viên được hoàn trả 100% số
                tiền thực tế đã đóng góp.
              </p>
              <p className="w-full text-caption font-caption text-neutral-600">
                Rời đội cá nhân không đồng nghĩa hủy toàn bộ đội; yêu cầu được
                xử lý theo chính sách tham gia đã chấp thuận.
              </p>
              <p className="w-full text-caption font-caption text-neutral-600">
                Trạng thái hoàn tiền chỉ được xác nhận khi đối tác thanh toán
                báo thành công.
              </p>
            </section>
            <section className="flex w-full flex-col items-start gap-3 rounded-lg border border-solid border-neutral-border bg-white px-6 py-6">
              <div className="flex w-full items-center justify-between gap-2">
                <h2 className="text-heading-3 font-heading-3 text-default-font">
                  {spotsLeft > 0 ? `Còn ${spotsLeft} chỗ trống` : "Đội đã đủ người"}
                </h2>
                <Badge variant={spotsLeft > 0 ? "success" : "neutral"}>
                  {spotsLeft > 0 ? "Đang mở" : "Đủ người"}
                </Badge>
              </div>
              <p className="w-full text-body font-body text-neutral-700">
                {spotsLeft > 0
                  ? `${team.activePlayers}/${team.maxPlayers} người đã xác nhận hoặc giữ chỗ. Đóng cọc ${formatVnd(team.depositAmount)} để giữ chỗ tham gia ngay.`
                  : `Đội đã đủ ${team.maxPlayers} người. Bạn vẫn có thể đăng nhập để theo dõi đội.`}
              </p>
              <Button
                className="h-10 w-full flex-none"
                variant="primary"
                onClick={(e) => { e.stopPropagation(); navigate("/dang-nhap"); }}
              >
                {spotsLeft > 0
                  ? `Đăng nhập để tham gia · Cọc ${formatVnd(team.depositAmount)}`
                  : "Đăng nhập để xem đội"}
              </Button>
              <p className="w-full text-caption font-caption text-neutral-600">
                Không thanh toán lại một giao dịch đang được xác minh. Quỹ chỉ
                nhận tối đa số tiền còn thiếu.
              </p>
              <SubframeCore.Popover.Root>
                <SubframeCore.Popover.Trigger asChild={true}>
                  <Button className="h-10 w-full flex-none" variant="secondary">
                    Chia sẻ đội
                  </Button>
                </SubframeCore.Popover.Trigger>
                <SubframeCore.Popover.Portal>
                  <SubframeCore.Popover.Content
                    side="top"
                    align="center"
                    sideOffset={8}
                    asChild={true}
                  >
                    <div className="flex w-72 flex-none flex-col items-start gap-2 rounded-xl border border-solid border-neutral-border bg-white px-4 py-3 shadow-lg shrink">
                      <span className="text-caption-bold font-caption-bold text-default-font">
                        Liên kết mời tham gia đội
                      </span>
                      <span className="w-full break-all text-caption font-caption text-neutral-700 rounded-md bg-neutral-50 px-2.5 py-1.5">
                        {shareUrl || "Đang tạo liên kết..."}
                      </span>
                      <button
                        type="button"
                        className="text-caption-bold font-caption-bold text-brand-700 underline disabled:opacity-50"
                        disabled={!shareUrl}
                        onClick={(event) => {
                          event.stopPropagation();
                          void copyShareLink();
                        }}
                      >
                        {copied ? "Đã sao chép liên kết" : "Sao chép liên kết"}
                      </button>
                      <span className="text-caption font-caption text-success-700">
                        Đã sẵn sàng để chia sẻ cho bạn bè
                      </span>
                    </div>
                  </SubframeCore.Popover.Content>
                </SubframeCore.Popover.Portal>
              </SubframeCore.Popover.Root>
            </section>
          </aside>
        </div>
      </main>
    </div>
  );
}

export default GuestTeamDetail;
