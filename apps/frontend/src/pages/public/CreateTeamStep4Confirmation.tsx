import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Button } from "@/ui/components/Button";
import {
  createMatch,
  formatVietnamTime,
  validUuid,
  type CreateMatchInput,
  type TeamDetailsInput,
} from "@/lib/matches-api";
import { getPublicSportConfig, type PublicSportConfig } from "@/lib/public-sports-api";
import {
  clearCreateTeamDraft,
  computeTeamFinance,
  formatDateDotTime,
  formatVnd,
  readCreateTeamDraft,
} from "@/lib/create-team-draft";

const CREATE_ERROR_MESSAGES: Record<string, string> = {
  "Authentication required":
    "Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại để tạo đội.",
  "Registration cutoff has passed":
    "Hạn đóng cọc cho trận này đã qua. Hãy quay lại bước 2 chọn ngày hoặc giờ khác.",
  "Deposits exceed court price":
    "Tiền cọc mỗi người nhân số người tối đa vượt quá tiền sân. Hãy giảm số người tối đa hoặc quay lại bước 2 kiểm tra tiền sân.",
  "Court slot is already reserved":
    "Khung giờ sân này đã có người đặt. Hãy quay lại bước 2 chọn khung giờ khác.",
  "Court or venue is not active":
    "Sân đối tác không còn hoạt động. Hãy quay lại bước 2 chọn sân khác.",
  "Court slot not found":
    "Không tìm thấy khung giờ sân. Hãy quay lại bước 2 chọn lại.",
  "Sport is not active or not found":
    "Môn thể thao không còn hoạt động. Hãy quay lại bước 1 chọn môn khác.",
  "Sport payment configuration is incomplete":
    "Cấu hình thanh toán cho môn này chưa đủ. Hãy thử môn khác.",
  "Match time range is invalid":
    "Thời gian thi đấu không hợp lệ. Hãy quay lại bước 2 kiểm tra giờ.",
  "Validation failed":
    "Dữ liệu chưa hợp lệ. Hãy kiểm tra lại thông tin ở các bước trước.",
};

function createErrorMessage(cause: unknown): string {
  if (!(cause instanceof Error)) return "Không thể tạo đội. Hãy thử lại.";
  return CREATE_ERROR_MESSAGES[cause.message] ?? cause.message;
}

function sportLabel(code: string): string {
  switch (code) {
    case "FOOTBALL":
      return "Bóng đá";
    case "BADMINTON":
      return "Cầu lông";
    case "PICKLEBALL":
      return "Pickleball";
    default:
      return code;
  }
}

function playTypeLabel(code: string | undefined): string {
  return code === "FIND_PLAYERS" ? "Tìm người chơi" : "Giao lưu";
}

function levelLabel(code: string | undefined): string {
  switch (code) {
    case "BEGINNER":
      return "Trình độ mới chơi";
    case "INTERMEDIATE":
      return "Trình độ trung bình";
    case "ADVANCED":
      return "Trình độ khá";
    default:
      return "Mọi trình độ";
  }
}

function CreateTeamStep4Confirm() {
  const navigate = useNavigate();
  const [draft] = useState(readCreateTeamDraft);
  const location = draft.location;
  const maxPlayers = draft.maxPlayers ?? 0;
  const teamReady = Boolean(draft.teamName && draft.sportCode && maxPlayers);
  const redirectTo = !teamReady ? "/tao-doi-1-thong-tin-doi"
    : !location ? "/tao-doi-2-san-va-thoi-gian" : null;

  const [config, setConfig] = useState<PublicSportConfig | null>(null);
  const [configLoading, setConfigLoading] = useState(true);
  const [configError, setConfigError] = useState("");
  const [configRevision, setConfigRevision] = useState(0);
  const [created, setCreated] = useState<{
    id: string;
    depositAmount: number;
    cutoffAt: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [invalid, setInvalid] = useState("");

  useEffect(() => {
    if (!redirectTo) return;
    navigate(redirectTo, { replace: true });
  }, [redirectTo, navigate]);

  useEffect(() => {
    if (!location) return;
    const controller = new AbortController();
    getPublicSportConfig(location.sportCode, controller.signal).then((value) => {
      if (controller.signal.aborted) return;
      setConfig(value);
      setConfigError("");
    }).catch((cause: unknown) => {
      if (!controller.signal.aborted) {
        setConfigError(cause instanceof Error ? cause.message : "Không thể tải cấu hình môn.");
      }
    }).finally(() => {
      if (!controller.signal.aborted) setConfigLoading(false);
    });
    return () => controller.abort();
  }, [location, configRevision]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || created) return;
    if (!location || !finance || finance.depositsExceedCourtPrice) {
      setInvalid("Thông tin quỹ chung chưa hợp lệ. Hãy quay lại bước 2 hoặc bước 3 để kiểm tra.");
      return;
    }
    const min = draft.minPlayers ?? 2;
    const max = draft.maxPlayers ?? 0;
    if (!Number.isInteger(min) || !Number.isInteger(max) || min < 1 || max > 100 || min > max) {
      setInvalid("Số người phải là số nguyên từ 1 đến 100 và tối thiểu không vượt tối đa.");
      return;
    }
    const team: TeamDetailsInput = {};
    if (draft.teamName?.trim()) team.teamName = draft.teamName.trim();
    if (draft.description?.trim()) team.description = draft.description.trim();
    if (draft.playType) team.playType = draft.playType;
    if (draft.level) team.level = draft.level;

    let input: CreateMatchInput;
    if (location.locationType === "MANUAL") {
      input = {
        locationType: "MANUAL",
        sportCode: location.sportCode,
        locationName: location.locationName,
        locationAddress: location.locationAddress,
        startsAt: location.startsAt,
        endsAt: location.endsAt,
        courtPrice: location.courtPrice,
        minPlayers: min,
        maxPlayers: max,
        ...team,
      };
    } else {
      if (!validUuid(location.courtSlotId)) {
        setInvalid("Khung giờ sân đối tác không hợp lệ. Hãy quay lại bước 2 để chọn lại.");
        return;
      }
      input = { courtSlotId: location.courtSlotId, minPlayers: min, maxPlayers: max, ...team };
    }
    setInvalid("");
    setError("");
    setBusy(true);
    try {
      const result = await createMatch(input);
      clearCreateTeamDraft();
      setCreated({
        id: result.match.id,
        depositAmount: result.match.depositAmount,
        cutoffAt: result.match.cutoffAt,
      });
    } catch (cause) {
      setError(createErrorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  if (redirectTo) {
    return <p role="status" className="p-8">Đang chuyển bước...</p>;
  }

  if (!location) return null;

  const locationName = location.locationType === "MANUAL" ? location.locationName : location.venueName;
  const locationAddress = location.locationType === "MANUAL" ? location.locationAddress : location.venueAddress;
  const locationPrice = location.locationType === "MANUAL" ? location.courtPrice : location.price;
  const finance = config
    ? computeTeamFinance({
        courtPrice: locationPrice,
        maxPlayers,
        startsAt: location.startsAt,
        depositAmount: config.defaultDepositAmount,
        cutoffMinutes: config.cutoffMinutes,
        settlementTimeoutMinutes: config.settlementTimeoutMinutes,
      })
    : null;
  const draftTeamName = draft.teamName?.trim() || "Đội của bạn";

  return (
    <div className="min-h-full w-full bg-neutral-50 font-['Be_Vietnam_Pro']">
      <AppHeader mode="player" />
      <main className="mx-auto flex w-full max-w-[960px] flex-col items-start gap-6 px-8 py-8 mobile:px-4">
        <h1 className="w-full text-heading-1 font-heading-1 text-default-font mobile:text-heading-2 mobile:font-heading-2">
          Tạo đội mới
        </h1>
        <nav className="grid w-full grid-cols-4 items-stretch gap-3 mobile:grid-cols-2" aria-label="Các bước tạo đội">
          <span className="text-caption font-caption text-neutral-600">1. Thông tin đội</span>
          <span className="text-caption font-caption text-neutral-600">2. Sân và thời gian</span>
          <span className="text-caption font-caption text-neutral-600">3. Quỹ chung</span>
          <span className="text-caption-bold font-caption-bold text-brand-700">4. Xác nhận</span>
        </nav>
        <form onSubmit={submit} className="flex w-full flex-col items-start gap-6" noValidate>
          <section className="flex w-full flex-col items-start gap-5 rounded-lg border border-solid border-neutral-border bg-white px-6 py-6" data-layer-name="Step form">
            <h2 className="text-heading-2 font-heading-2 text-default-font">Kiểm tra trước khi tạo đội</h2>
            {created ? (
              <div role="status" className="flex w-full flex-col items-start gap-3 rounded-lg bg-brand-50 p-4">
                <strong className="text-body-bold text-default-font">Đã tạo đội. Mã trận: {created.id}</strong>
                <p className="text-body text-neutral-700">
                  Tiền cọc đội trưởng: {formatVnd(created.depositAmount)} · Hạn đóng cọc: {formatDateDotTime(created.cutoffAt)}
                </p>
                <p className="text-body text-neutral-700">
                  Thanh toán cọc của đội trưởng chưa được xác nhận. Mở trang thanh toán để xem khoản cọc và tiếp tục qua PayOS.
                </p>
                <Link to={`/thanh-toan?matchId=${created.id}`} className="self-start rounded-lg bg-brand-600 px-5 py-3 font-semibold text-white">
                  Xem thanh toán và trạng thái
                </Link>
              </div>
            ) : (
              <>
                {configLoading && <p role="status" className="text-body text-neutral-600">Đang tải cấu hình môn…</p>}
                {configError && (
                  <p role="alert" className="text-body text-error-700">
                    {configError}{" "}
                    <button type="button" className="underline" onClick={() => { setConfigLoading(true); setConfigRevision((value) => value + 1); }}>Thử lại</button>
                  </p>
                )}
                {!configLoading && !configError && finance && config && (
                  <>
                    <div className="flex w-full flex-col items-start gap-2">
                      <h3 className="text-heading-3 font-heading-3 text-default-font">{draftTeamName}</h3>
                      <p className="text-body text-neutral-700">
                        {sportLabel(location.sportCode)} · {playTypeLabel(draft.playType)} · {levelLabel(draft.level)} · Tối đa {maxPlayers} người, gồm bạn
                      </p>
                      {draft.description?.trim() && (
                        <p className="text-body text-neutral-700">{draft.description.trim()}</p>
                      )}
                    </div>
                    <hr className="w-full border-neutral-200" />
                    <div className="flex w-full flex-col items-start gap-2">
                      <h3 className="text-heading-3 font-heading-3 text-default-font">Sân và thời gian</h3>
                      <p className="text-body text-neutral-700">
                        {location.locationType === "MANUAL" ? "Địa điểm nhập tay" : "Sân đối tác"} · {locationName}
                      </p>
                      <p className="text-body text-neutral-700">{locationAddress}</p>
                      <p className="text-body text-neutral-700">
                        {formatDateDotTime(location.startsAt)}–{formatVietnamTime(location.endsAt)} · Tổng tiền sân {formatVnd(locationPrice)}
                      </p>
                      {location.locationType === "PARTNER_VENUE" ? (
                        <>
                          <p className="text-body font-body text-default-font">
                            Giữ chỗ tạm thời đến {formatDateDotTime(finance.cutoffAt)}
                          </p>
                          <p className="text-caption font-caption text-warning-800">
                            Chưa xác nhận đặt sân. Đối tác sân cần duyệt trước Cut Off.
                          </p>
                        </>
                      ) : (
                        <p className="text-caption font-caption text-warning-800">
                          Trận nhập tay không cần đối tác duyệt sân. Tiền cọc và hạn đóng cọc do cấu hình môn quyết định.
                        </p>
                      )}
                    </div>
                    <hr className="w-full border-neutral-200" />
                    <div className="flex w-full flex-col items-start gap-2">
                      <h3 className="text-heading-3 font-heading-3 text-default-font">Quỹ chung của đội</h3>
                      <div className="flex w-full items-start justify-between gap-3">
                        <span className="text-body text-neutral-700">Tổng tiền sân</span>
                        <span className="text-body-bold font-body-bold text-default-font">{formatVnd(locationPrice)}</span>
                      </div>
                      <div className="flex w-full items-start justify-between gap-3">
                        <span className="text-body text-neutral-700">Phụ phí dự kiến</span>
                        <span className="text-body-bold font-body-bold text-default-font">Không có</span>
                      </div>
                      <div className="flex w-full items-start justify-between gap-3">
                        <span className="text-body text-neutral-700">Tổng chi phí</span>
                        <span className="text-body-bold font-body-bold text-default-font">{formatVnd(locationPrice)}</span>
                      </div>
                      <div className="flex w-full items-start justify-between gap-3">
                        <span className="text-body text-neutral-700">Số người tối đa / số người chia tiền</span>
                        <span className="text-body-bold font-body-bold text-default-font">{maxPlayers} người, gồm bạn</span>
                      </div>
                      <div className="flex w-full items-start justify-between gap-3">
                        <span className="text-body text-neutral-700">Tiền cọc mỗi thành viên</span>
                        <span className="text-body-bold font-body-bold text-default-font">{formatVnd(config.defaultDepositAmount)}</span>
                      </div>
                      <div className="flex w-full items-start justify-between gap-3">
                        <span className="text-body text-neutral-700">Phần mỗi người (dự kiến chia đều)</span>
                        <span className="text-body-bold font-body-bold text-default-font">{formatVnd(finance.equalShare)}/người</span>
                      </div>
                      <div className="flex w-full items-start justify-between gap-3">
                        <span className="text-body text-neutral-700">Phần chủ kèo dự kiến bổ sung</span>
                        <span className="text-heading-3 font-heading-3 text-brand-700">{formatVnd(finance.captainTopUp)}</span>
                      </div>
                      <div className="flex w-full items-start justify-between gap-3">
                        <span className="text-body text-neutral-700">Cọc của bạn (thanh toán khi tạo đội)</span>
                        <span className="text-body-bold font-body-bold text-default-font">{formatVnd(finance.hostDeposit)}</span>
                      </div>
                      <p className="text-caption font-caption text-neutral-600">
                        Dự kiến thu = ({maxPlayers} − 1) thành viên × {formatVnd(config.defaultDepositAmount)} = {formatVnd(finance.expectedMemberDeposits)}. Phần chủ kèo bổ sung = tiền sân − đóng góp thành công. Chia đều làm tròn lên bội số 1.000đ; phần chênh lệch {formatVnd(finance.roundingDifference)} ghi vào quỹ cầu/nước.
                      </p>
                    </div>
                    <hr className="w-full border-neutral-200" />
                    <div className="flex w-full flex-col items-start gap-2">
                      <h3 className="text-heading-3 font-heading-3 text-default-font">Hạn chót</h3>
                      <div className="flex w-full items-start justify-between gap-3">
                        <span className="text-body text-neutral-700">Hạn đóng cọc (Cut Off)</span>
                        <span className="text-body-bold font-body-bold text-default-font">{formatDateDotTime(finance.cutoffAt)}</span>
                      </div>
                      <div className="flex w-full items-start justify-between gap-3">
                        <span className="text-body text-neutral-700">Hạn bạn bổ sung</span>
                        <span className="text-body-bold font-body-bold text-default-font">{formatDateDotTime(finance.settlementDeadline)}</span>
                      </div>
                      <p className="text-caption font-caption text-neutral-600">
                        Cut Off = giờ bắt đầu − {config.cutoffMinutes} phút. Hạn bạn bổ sung = Cut Off + {config.settlementTimeoutMinutes} phút. Các hạn do hệ thống tính, không thể sửa.
                      </p>
                    </div>
                    <div className="flex w-full flex-col items-start gap-2 rounded-lg bg-neutral-100 p-4">
                      <h3 className="text-body-bold font-body-bold text-default-font">Chính sách tham gia</h3>
                      <p className="text-caption font-caption text-neutral-700">
                        Thành viên phải thanh toán cọc thành công trước khi được xác nhận. Chỉ xác nhận đặt sân sau khi quỹ đủ và đối tác sân chấp thuận.
                      </p>
                      <p className="text-caption font-caption text-neutral-700">
                        Khi toàn đội bị hủy, mọi người nhận lại 100% đóng góp thực tế, không chia đều tổng quỹ. Rời đội cá nhân được xử lý riêng.
                      </p>
                      <p className="text-caption font-caption text-neutral-700">
                        Tạo đội không đồng nghĩa đã thu tiền hay đã xác nhận sân. Bạn không có quyền rút hoặc chuyển tiền quỹ.
                      </p>
                    </div>
                    {finance.depositsExceedCourtPrice && (
                      <p role="alert" className="w-full text-body text-error-700">
                        Tiền cọc mỗi người nhân số người tối đa vượt quá tiền sân. Hãy quay lại bước 1 hoặc bước 2 để chỉnh.
                      </p>
                    )}
                  </>
                )}
              </>
            )}
            {invalid && <p role="alert" className="text-body text-error-700">{invalid}</p>}
            {error && <p role="alert" className="text-body text-error-700">{error}</p>}
          </section>
          {!created && (
            <div className="flex w-full flex-wrap justify-between gap-3 items-stretch" data-layer-name="Step actions">
              <Button
                className="mobile:grow mobile:shrink-0 mobile:basis-0"
                variant="secondary"
                onClick={(event) => { event.stopPropagation(); navigate("/tao-doi-3-thiet-lap-quy-chung"); }}
              >
                Quay lại
              </Button>
              <Button
                className="mobile:grow mobile:shrink-0 mobile:basis-0"
                type="submit"
                disabled={busy || configLoading || !!configError || !finance || finance.depositsExceedCourtPrice}
              >
                {busy ? "Đang tạo đội…" : "Xác nhận tạo đội"}
              </Button>
            </div>
          )}
        </form>
      </main>
    </div>
  );
}

export default CreateTeamStep4Confirm;
