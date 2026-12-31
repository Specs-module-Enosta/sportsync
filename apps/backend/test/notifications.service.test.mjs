import assert from "node:assert/strict";
import test from "node:test";
import { createNotification, createNotifications, localizeNotificationContent } from "../dist/modules/system/notifications/notifications.service.js";

function recordingTransaction(result = [{ id: "notification-id" }]) {
  const recorded = { insertCalls: 0, values: undefined, conflict: undefined };
  const chain = {
    values(values) { recorded.values = values; return chain; },
    onConflictDoNothing(options) { recorded.conflict = options; return chain; },
    returning() { return Promise.resolve(result); },
  };
  return {
    recorded,
    tx: { insert() { recorded.insertCalls += 1; return chain; } },
  };
}

test("createNotification persists centralized metadata with a unique event key", async () => {
  const { tx, recorded } = recordingTransaction();
  const created = await createNotification(tx, {
    userId: "user-id",
    type: "BOOKING_CONFIRMED",
    category: "BOOKING",
    title: "Booking confirmed",
    body: "The booking was confirmed.",
    entityType: "BOOKING",
    entityId: "booking-id",
    targetUrl: "/nguoi-choi/trang-thai-dat-san?bookingId=booking-id",
    dedupeKey: "booking:booking-id:confirmed",
  });

  assert.deepEqual(created, { id: "notification-id" });
  assert.equal(recorded.values.category, "BOOKING");
  assert.equal(recorded.values.title, "Đặt sân thành công");
  assert.equal(recorded.values.body, "Lượt đặt sân đã được xác nhận.");
  assert.equal(recorded.values.entityId, "booking-id");
  assert.equal(recorded.values.targetUrl, "/nguoi-choi/trang-thai-dat-san?bookingId=booking-id");
  assert.equal(recorded.values.dedupeKey, "booking:booking-id:confirmed");
  assert.ok(recorded.conflict?.target);
});

test("createNotifications writes a batch and rejects external navigation targets", async () => {
  const { tx, recorded } = recordingTransaction([{ id: "one" }, { id: "two" }]);
  const created = await createNotifications(tx, [
    { userId: "user-one", type: "SYSTEM", title: "One", body: "One", dedupeKey: "one" },
    { userId: "user-two", type: "SYSTEM", title: "Two", body: "Two", dedupeKey: "two" },
  ]);

  assert.equal(created.length, 2);
  assert.equal(recorded.insertCalls, 1);
  assert.equal(recorded.values.length, 2);
  assert.ok(recorded.conflict?.target);

  const invalid = recordingTransaction();
  await assert.rejects(createNotification(invalid.tx, {
    userId: "user-id", type: "SYSTEM", title: "External", body: "External",
    targetUrl: "https://example.com/other-user",
  }), /same-origin path/);
  assert.equal(invalid.recorded.insertCalls, 0);
});

test("legacy English account and venue notifications display in Vietnamese", () => {
  assert.deepEqual(localizeNotificationContent("ACCOUNT_REGISTERED", "Account created", "Welcome to Sport Sync. Your account is ready."), {
    title: "Tài khoản đã được tạo",
    body: "Chào mừng bạn đến với Sport Sync. Tài khoản của bạn đã sẵn sàng.",
  });
  assert.deepEqual(localizeNotificationContent("VENUE_CREATED", "Venue created successfully", "Court House is ready to manage on Sport Sync."), {
    title: "Cụm sân đã được tạo",
    body: "Cụm sân Court House đã sẵn sàng hoạt động.",
  });
  assert.deepEqual(localizeNotificationContent("VENUE_UPDATED", "Venue information updated", "Court House venue details were updated successfully."), {
    title: "Đã lưu thay đổi cụm sân",
    body: "Thông tin cụm sân Court House đã được cập nhật thành công.",
  });
  assert.deepEqual(localizeNotificationContent("BOOKING_CONFIRMED", "Đặt sân thành công", "Lượt đặt sân đã được xác nhận."), {
    title: "Đặt sân thành công",
    body: "Lượt đặt sân đã được xác nhận.",
  });
});

test("system match cancellation and refund reason codes display in Vietnamese, including persisted notifications", async () => {
  const reasons = {
    HOST_DEPOSIT_EXPIRED: "đội trưởng quá hạn đóng cọc",
    SETTLEMENT_EXPIRED: "quá hạn thanh toán phần còn lại",
    VENUE_NOT_APPROVED: "sân chưa duyệt yêu cầu đặt sân",
    NOT_ENOUGH_PAID_PLAYERS: "chưa đủ người chơi đã thanh toán",
    VENUE_REJECTED: "sân từ chối yêu cầu đặt sân",
    LATE_OR_CANCELLED_PAYMENT: "thanh toán quá hạn hoặc trận đã bị hủy",
    EXCESS_SETTLEMENT: "thanh toán vượt số tiền cần thiết",
  };
  for (const [code, label] of Object.entries(reasons)) {
    for (const [type, body] of [
      ["MATCH_CANCELLED", `Trận đã hủy: ${code}.`],
      ["MATCH_CANCELLED", `Yêu cầu đặt sân đã hủy: ${code}.`],
      ["REFUND", `Đã hoàn 10000 VND vào ví do ${code}.`],
    ]) {
      const localized = localizeNotificationContent(type, "Thông báo trận đấu", body);
      assert.equal(localized.body, body.replace(code, label));
      const { tx, recorded } = recordingTransaction();
      await createNotification(tx, { userId: "user-id", type, title: "Thông báo trận đấu", body });
      assert.equal(recorded.values.body, localized.body);
    }
  }
  const { tx, recorded } = recordingTransaction();
  await createNotifications(tx, [
    { userId: "user-id", type: "REFUND", title: "Thông báo trận đấu", body: "Đã hoàn 10000 VND vào ví do EXCESS_SETTLEMENT." },
  ]);
  assert.equal(recorded.values[0].body, "Đã hoàn 10000 VND vào ví do thanh toán vượt số tiền cần thiết.");
  assert.deepEqual(localizeNotificationContent("SYSTEM", "Thông báo quản trị", "VENUE_REJECTED"), {
    title: "Thông báo quản trị", body: "VENUE_REJECTED",
  });
  assert.deepEqual(localizeNotificationContent("MATCH_CANCELLED", "Thông báo trận đấu", "Trận đã hủy: Lý do do người dùng nhập."), {
    title: "Thông báo trận đấu", body: "Trận đã hủy: Lý do do người dùng nhập.",
  });
});
