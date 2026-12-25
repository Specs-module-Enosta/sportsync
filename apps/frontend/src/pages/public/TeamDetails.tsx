"use client";

import React from "react";
import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Avatar } from "@/ui/components/Avatar";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";
import * as SubframeCore from "@subframe/core";

function TeamDetail() {
  const navigate = useNavigate();
  return (
    <div
      className="flex w-full flex-col items-start bg-neutral-50 min-h-full font-['Be_Vietnam_Pro']"
    >
      <AppHeader mode="player" />
      <main
        className="flex w-full max-w-[1200px] flex-col items-start gap-6 px-8 py-8 mx-auto mobile:px-4 mobile:py-5"
      >
        <div
          className="flex w-full flex-wrap gap-3 items-stretch"
        >
          <span
            className="text-caption font-caption text-neutral-600"
          >
            Khám phá / Bóng đá / Chi tiết đội
          </span>
          <span
            className="text-caption-bold font-caption-bold text-warning-800"
          >
            Chờ đội trưởng bổ sung tiền
          </span>
        </div>
        <h1
          className="w-full text-heading-1 font-heading-1 text-default-font mobile:text-heading-2 mobile:font-heading-2"
        >
          Đội bóng đá giao lưu Hải Châu
        </h1>
        <p
          className="w-full text-body font-body text-neutral-600"
        >
          Chủ Nhật, 20/12/2026 · 18:00–19:00 · Sân bóng đá Tuyên Sơn, Hải Châu,
          Đà Nẵng
        </p>
        <div
          className="w-full gap-6 grid grid-cols-[minmax(0,1fr)_360px] items-stretch mobile:grid-cols-1 mobile:items-stretch"
          data-layer-name="Match content"
        >
          <section
            className="flex min-w-[0px] flex-col items-start gap-5"
            data-layer-name="Match information"
          >
            <section
              className="flex w-full flex-col items-start gap-4 rounded-lg border border-solid border-neutral-border bg-white px-6 py-6"
            >
              <h2
                className="w-full text-heading-3 font-heading-3 text-default-font"
              >
                Thông tin đội
              </h2>
              <div
                className="flex w-full items-center gap-3"
              >
                <Avatar size="large" image="" />
                <span
                  className="text-body-bold font-body-bold text-default-font"
                >
                  Minh Phạm · Đội trưởng
                </span>
              </div>
              <p
                className="w-full text-body font-body text-neutral-700"
              >
                Bóng đá · Giao lưu · Trình độ trung bình · 10 người tối đa
              </p>
              <p
                className="w-full text-body font-body text-neutral-700"
              >
                Giao lưu vui vẻ sau giờ làm. Có mặt trước 15 phút, mang giày sân
                cỏ nhân tạo và áo sáng màu.
              </p>
              <div
                className="flex w-full flex-col items-start gap-2 rounded-md bg-warning-50 px-4 py-4"
              >
                <span
                  className="w-full text-body-bold font-body-bold text-warning-800"
                >
                  Đang giữ chỗ tạm thời
                </span>
                <p
                  className="w-full text-caption font-caption text-warning-800"
                >
                  Chưa xác nhận đặt sân. Chỉ chuyển sang bước xác nhận sân khi
                  quỹ đã đủ 200.000đ và được đối tác xác nhận.
                </p>
              </div>
            </section>
            <section
              className="flex w-full flex-col items-start gap-3 rounded-lg border border-solid border-neutral-border bg-white px-6 py-6"
            >
              <h2
                className="w-full text-heading-3 font-heading-3 text-default-font"
              >
                Danh sách thành viên
              </h2>
              <p
                className="w-full text-caption font-caption text-neutral-600"
              >
                7 thành viên đã đóng cọc · 1 đội trưởng chờ bổ sung (8/10 chỗ).
                Chỉ xác nhận thành viên sau khi thanh toán thành công.
              </p>
              <div
                className="flex w-full flex-col items-start"
                data-layer-name="Member list"
              >
                <div
                  className="flex w-full flex-wrap items-center gap-3 border-b border-solid border-neutral-100 py-3"
                >
                  <Avatar image="" />
                  <span
                    className="text-body-bold font-body-bold text-default-font grow"
                  >
                    Minh Phạm
                  </span>
                  <span
                    className="text-caption font-caption text-warning-800"
                  >
                    Đội trưởng · Chờ bổ sung
                  </span>
                </div>
                <div
                  className="flex w-full flex-wrap items-center gap-3 border-b border-solid border-neutral-100 py-3"
                >
                  <Avatar image="" />
                  <span
                    className="text-body-bold font-body-bold text-default-font grow"
                  >
                    Nguyễn Văn An
                  </span>
                  <span
                    className="text-caption font-caption text-success-800"
                  >
                    Đã xác nhận · Đã cọc 10.000đ
                  </span>
                </div>
                <div
                  className="flex w-full flex-wrap items-center gap-3 border-b border-solid border-neutral-100 py-3"
                >
                  <Avatar image="" />
                  <span
                    className="text-body-bold font-body-bold text-default-font grow"
                  >
                    Trần Minh Bình
                  </span>
                  <span
                    className="text-caption font-caption text-success-800"
                  >
                    Đã xác nhận · Đã cọc 10.000đ
                  </span>
                </div>
                <div
                  className="flex w-full flex-wrap items-center gap-3 border-b border-solid border-neutral-100 py-3"
                >
                  <Avatar image="" />
                  <span
                    className="text-body-bold font-body-bold text-default-font grow"
                  >
                    Lê Quốc Cường
                  </span>
                  <span
                    className="text-caption font-caption text-success-800"
                  >
                    Đã xác nhận · Đã cọc 10.000đ
                  </span>
                </div>
                <div
                  className="flex w-full flex-wrap items-center gap-3 border-b border-solid border-neutral-100 py-3"
                >
                  <Avatar image="" />
                  <span
                    className="text-body-bold font-body-bold text-default-font grow"
                  >
                    Phạm Hải Dương
                  </span>
                  <span
                    className="text-caption font-caption text-success-800"
                  >
                    Đã xác nhận · Đã cọc 10.000đ
                  </span>
                </div>
                <div
                  className="flex w-full flex-wrap items-center gap-3 border-b border-solid border-neutral-100 py-3"
                >
                  <Avatar image="" />
                  <span
                    className="text-body-bold font-body-bold text-default-font grow"
                  >
                    Nguyễn Đức Huy
                  </span>
                  <span
                    className="text-caption font-caption text-success-800"
                  >
                    Đã xác nhận · Đã cọc 10.000đ
                  </span>
                </div>
                <div
                  className="flex w-full flex-wrap items-center gap-3 border-b border-solid border-neutral-100 py-3"
                >
                  <Avatar image="" />
                  <span
                    className="text-body-bold font-body-bold text-default-font grow"
                  >
                    Võ Thành Long
                  </span>
                  <span
                    className="text-caption font-caption text-success-800"
                  >
                    Đã xác nhận · Đã cọc 10.000đ
                  </span>
                </div>
                <div
                  className="flex w-full flex-wrap items-center gap-3 border-b border-solid border-neutral-100 py-3"
                >
                  <Avatar image="" />
                  <span
                    className="text-body-bold font-body-bold text-default-font grow"
                  >
                    Đặng Hoàng Nam
                  </span>
                  <span
                    className="text-caption font-caption text-success-800"
                  >
                    Đã xác nhận · Đã cọc 10.000đ
                  </span>
                </div>
              </div>
            </section>
            <section
              className="flex w-full flex-col items-start gap-3 rounded-lg border border-solid border-neutral-border bg-white px-6 py-6"
            >
              <h2
                className="w-full text-heading-3 font-heading-3 text-default-font"
              >
                Lịch sử đóng góp
              </h2>
              <p
                className="w-full text-caption font-caption text-neutral-600"
              >
                Quỹ DOI-2012-HC · Chỉ các giao dịch thành công được cộng vào
                quỹ. Không công khai thông tin ngân hàng.
              </p>
              <div
                className="flex w-full flex-col items-start"
                data-layer-name="Contribution list"
              >
                <div
                  className="flex w-full flex-wrap items-center gap-3 border-b border-solid border-neutral-100 py-3"
                >
                  <Avatar image="" />
                  <div
                    className="flex flex-col items-start grow"
                  >
                    <span
                      className="w-full text-body-bold font-body-bold text-default-font"
                    >
                      Nguyễn Văn An
                    </span>
                    <span
                      className="w-full text-caption font-caption text-neutral-600"
                    >
                      17/12/2026 · 09:30 · Tiền cọc
                    </span>
                  </div>
                  <span
                    className="text-body-bold font-body-bold text-default-font"
                  >
                    +10.000đ
                  </span>
                  <span
                    className="text-caption font-caption text-success-800"
                  >
                    Thành công
                  </span>
                </div>
                <div
                  className="flex w-full flex-wrap items-center gap-3 border-b border-solid border-neutral-100 py-3"
                >
                  <Avatar image="" />
                  <div
                    className="flex flex-col items-start grow"
                  >
                    <span
                      className="w-full text-body-bold font-body-bold text-default-font"
                    >
                      Trần Minh Bình
                    </span>
                    <span
                      className="w-full text-caption font-caption text-neutral-600"
                    >
                      17/12/2026 · 09:30 · Tiền cọc
                    </span>
                  </div>
                  <span
                    className="text-body-bold font-body-bold text-default-font"
                  >
                    +10.000đ
                  </span>
                  <span
                    className="text-caption font-caption text-success-800"
                  >
                    Thành công
                  </span>
                </div>
                <div
                  className="flex w-full flex-wrap items-center gap-3 border-b border-solid border-neutral-100 py-3"
                >
                  <Avatar image="" />
                  <div
                    className="flex flex-col items-start grow"
                  >
                    <span
                      className="w-full text-body-bold font-body-bold text-default-font"
                    >
                      Lê Quốc Cường
                    </span>
                    <span
                      className="w-full text-caption font-caption text-neutral-600"
                    >
                      17/12/2026 · 09:30 · Tiền cọc
                    </span>
                  </div>
                  <span
                    className="text-body-bold font-body-bold text-default-font"
                  >
                    +10.000đ
                  </span>
                  <span
                    className="text-caption font-caption text-success-800"
                  >
                    Thành công
                  </span>
                </div>
                <div
                  className="flex w-full flex-wrap items-center gap-3 border-b border-solid border-neutral-100 py-3"
                >
                  <Avatar image="" />
                  <div
                    className="flex flex-col items-start grow"
                  >
                    <span
                      className="w-full text-body-bold font-body-bold text-default-font"
                    >
                      Phạm Hải Dương
                    </span>
                    <span
                      className="w-full text-caption font-caption text-neutral-600"
                    >
                      17/12/2026 · 09:30 · Tiền cọc
                    </span>
                  </div>
                  <span
                    className="text-body-bold font-body-bold text-default-font"
                  >
                    +10.000đ
                  </span>
                  <span
                    className="text-caption font-caption text-success-800"
                  >
                    Thành công
                  </span>
                </div>
                <div
                  className="flex w-full flex-wrap items-center gap-3 border-b border-solid border-neutral-100 py-3"
                >
                  <Avatar image="" />
                  <div
                    className="flex flex-col items-start grow"
                  >
                    <span
                      className="w-full text-body-bold font-body-bold text-default-font"
                    >
                      Nguyễn Đức Huy
                    </span>
                    <span
                      className="w-full text-caption font-caption text-neutral-600"
                    >
                      17/12/2026 · 09:30 · Tiền cọc
                    </span>
                  </div>
                  <span
                    className="text-body-bold font-body-bold text-default-font"
                  >
                    +10.000đ
                  </span>
                  <span
                    className="text-caption font-caption text-success-800"
                  >
                    Thành công
                  </span>
                </div>
                <div
                  className="flex w-full flex-wrap items-center gap-3 border-b border-solid border-neutral-100 py-3"
                >
                  <Avatar image="" />
                  <div
                    className="flex flex-col items-start grow"
                  >
                    <span
                      className="w-full text-body-bold font-body-bold text-default-font"
                    >
                      Võ Thành Long
                    </span>
                    <span
                      className="w-full text-caption font-caption text-neutral-600"
                    >
                      17/12/2026 · 09:30 · Tiền cọc
                    </span>
                  </div>
                  <span
                    className="text-body-bold font-body-bold text-default-font"
                  >
                    +10.000đ
                  </span>
                  <span
                    className="text-caption font-caption text-success-800"
                  >
                    Thành công
                  </span>
                </div>
                <div
                  className="flex w-full flex-wrap items-center gap-3 border-b border-solid border-neutral-100 py-3"
                >
                  <Avatar image="" />
                  <div
                    className="flex flex-col items-start grow"
                  >
                    <span
                      className="w-full text-body-bold font-body-bold text-default-font"
                    >
                      Đặng Hoàng Nam
                    </span>
                    <span
                      className="w-full text-caption font-caption text-neutral-600"
                    >
                      17/12/2026 · 09:30 · Tiền cọc
                    </span>
                  </div>
                  <span
                    className="text-body-bold font-body-bold text-default-font"
                  >
                    +10.000đ
                  </span>
                  <span
                    className="text-caption font-caption text-success-800"
                  >
                    Thành công
                  </span>
                </div>
              </div>
            </section>
          </section>
          <aside
            className="flex min-w-[0px] flex-col items-start gap-5 mobile:order-first"
            data-layer-name="Match fund"
          >
            <section
              className="flex w-full flex-col items-start gap-4 rounded-lg border border-solid border-brand-200 bg-white px-6 py-6"
            >
              <h2
                className="w-full text-heading-3 font-heading-3 text-default-font"
              >
                Quỹ chung của đội
              </h2>
              <span
                className="w-full text-heading-2 font-heading-2 text-default-font"
              >
                70.000đ / 200.000đ
              </span>
              <div
                className="flex h-2 w-full flex-none items-start rounded-full bg-neutral-100 shrink"
              >
                <div
                  className="flex h-2 items-start rounded-full bg-brand-600 w-[35%]"
                />
              </div>
              <p
                className="w-full text-body-bold font-body-bold text-warning-800"
              >
                Còn thiếu 130.000đ · Đạt 35%
              </p>
              <p
                className="w-full text-body font-body text-neutral-700"
              >
                Cọc tham gia: 10.000đ
              </p>
              <p
                className="w-full text-body font-body text-neutral-700"
              >
                Dự kiến chia đều: 20.000đ/người
              </p>
              <div
                className="flex w-full flex-col items-start gap-1 rounded-md bg-warning-50 px-4 py-4"
              >
                <span
                  className="w-full text-caption font-caption text-warning-800"
                >
                  Hạn hoàn thành: 19/12/2026 · 18:00
                </span>
                <span
                  className="w-full text-heading-3 font-heading-3 text-warning-800"
                >
                  Còn 02 ngày 06 giờ
                </span>
              </div>
              <p
                className="w-full text-caption font-caption text-neutral-600"
              >
                Đội trưởng cần bổ sung 130.000đ. Khoản bổ sung được tính theo số
                dư còn thiếu tại thời điểm thanh toán.
              </p>
              <p
                className="w-full text-caption font-caption text-neutral-600"
              >
                Mọi khoản đóng góp đều được ghi nhận riêng biệt. Tiền trong quỹ
                không thuộc quyền rút của đội trưởng.
              </p>
              <p
                className="w-full text-caption font-caption text-neutral-600"
              >
                SportSync điều phối thanh toán qua đối tác thanh toán; đội
                trưởng không giữ tiền.
              </p>
            </section>
            <section
              className="flex w-full flex-col items-start gap-3 rounded-lg border border-solid border-neutral-border bg-white px-6 py-6"
            >
              <h2
                className="w-full text-heading-3 font-heading-3 text-default-font"
              >
                Chính sách hoàn tiền
              </h2>
              <p
                className="w-full text-body font-body text-neutral-700"
              >
                Khi toàn bộ đội bị hủy, mỗi thành viên được hoàn trả 100% số
                tiền thực tế đã đóng góp.
              </p>
              <p
                className="w-full text-caption font-caption text-neutral-600"
              >
                Rời đội cá nhân không đồng nghĩa hủy toàn bộ đội; yêu cầu được
                xử lý theo chính sách tham gia đã chấp thuận.
              </p>
              <p
                className="w-full text-caption font-caption text-neutral-600"
              >
                Trạng thái hoàn tiền chỉ được xác nhận khi đối tác thanh toán
                báo thành công.
              </p>
            </section>
            <section
              className="flex w-full flex-col items-start gap-3 rounded-lg border border-solid border-neutral-border bg-white px-6 py-6"
            >
              <div
                className="flex w-full items-center justify-between gap-2"
              >
                <h2
                  className="text-heading-3 font-heading-3 text-default-font"
                >
                  Còn 2 chỗ trống
                </h2>
                <Badge variant="success">
                  Đang mở
                </Badge>
              </div>
              <p
                className="w-full text-body font-body text-neutral-700"
              >
                7 thành viên đã đóng cọc và đội trưởng (8/10 người). Đóng cọc
                10.000đ để giữ chỗ tham gia ngay.
              </p>
              <Button
                className="h-10 w-full flex-none"
                variant="primary"
                onClick={(e) => { e.stopPropagation(); navigate("/xac-nhan-tham-gia-doi"); }}
              >
                Tham gia đội · Cọc 10.000đ
              </Button>
              <p
                className="w-full text-caption font-caption text-neutral-600"
              >
                Không thanh toán lại một giao dịch đang được xác minh. Quỹ chỉ
                nhận tối đa số tiền còn thiếu.
              </p>
              <SubframeCore.Popover.Root>
                <SubframeCore.Popover.Trigger asChild={true}>
                  <Button
                    className="h-10 w-full flex-none"
                    variant="secondary"
                    onClick={() => {}}
                  >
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
                    <div
                      className="flex w-72 flex-none flex-col items-start gap-2 rounded-xl border border-solid border-neutral-border bg-white px-4 py-3 shadow-lg shrink"
                    >
                      <span
                        className="text-caption-bold font-caption-bold text-default-font"
                      >
                        Liên kết mời tham gia đội
                      </span>
                      <span
                        className="w-full text-caption font-caption text-neutral-700 rounded-md bg-neutral-50 px-2.5 py-1.5"
                      >
                        https://sportsync.vn/doi/DOI-2012-HC
                      </span>
                      <span
                        className="text-caption font-caption text-success-700"
                      >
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
      <nav
        className="w-full items-start border-t border-solid border-neutral-200 bg-white px-2 py-2 hidden grid-cols-4 mobile:grid"
      >
        <span
          className="font-['Be_Vietnam_Pro'] text-[12px] font-[600] leading-[16px] text-brand-700 text-center cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/kham-pha-doi"); }}
        >
          Khám phá
        </span>
        <span
          className="font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[16px] text-neutral-600 text-center cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/doi-cua-toi"); }}
        >
          Đội của tôi
        </span>
        <span
          className="font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[16px] text-neutral-600 text-center cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/tao-doi-1-thong-tin-doi"); }}
        >
          Tạo đội
        </span>
        <span
          className="font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[16px] text-neutral-600 text-center cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/trung-tam-thong-bao"); }}
        >
          Thông báo
        </span>
      </nav>
    </div>
  );
}

export default TeamDetail;
