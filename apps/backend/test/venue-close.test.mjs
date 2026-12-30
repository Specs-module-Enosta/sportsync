import assert from "node:assert/strict";
import { test } from "node:test";
import { HTTPException } from "hono/http-exception";
import { updateVenueStatus } from "../dist/modules/venue/courts/courts.service.js";

const ownerId = "11111111-1111-4111-8111-111111111111";
const venueId = "22222222-2222-4222-8222-222222222222";

function ownedVenue(overrides = {}) {
  return {
    id: venueId,
    name: "Sân Thể Thao Hải Châu",
    address: "123 Nguyễn Văn Linh",
    areaName: "Hải Châu",
    city: "Da Nang",
    latitude: 16.06,
    longitude: 108.22,
    status: "ACTIVE",
    suspendedAt: null,
    createdAt: new Date("2026-12-01T00:00:00Z"),
    ...overrides,
  };
}

function rejectStatus(status) {
  return (error) => error instanceof HTTPException && error.status === status;
}

function mockDb(venue) {
  const updates = [];
  const notifications = [];
  const db = {
    transaction: (run) => run(db),
    select: () => ({
      from: () => ({
        where: () => ({
          limit: async () => (venue ? [venue] : []),
        }),
      }),
    }),
    update: () => ({
      set: (values) => {
        updates.push(values);
        return {
          where: () => ({
            returning: async () => [{ ...venue, ...values }],
          }),
        };
      },
    }),
    insert: () => ({ values: (values) => {
      notifications.push(values);
      const query = {
        onConflictDoNothing: () => query,
        returning: async () => [{ id: "notification-id" }],
      };
      return query;
    } }),
  };
  return { db, updates, notifications };
}

test("owner can close an ACTIVE venue and reopen a CLOSED venue", async () => {
  const active = mockDb(ownedVenue({ status: "ACTIVE" }));
  const closed = await updateVenueStatus(active.db, ownerId, venueId, { status: "CLOSED" });
  assert.equal(closed.status, "CLOSED");
  assert.deepEqual(active.updates, [{ status: "CLOSED" }]);
  assert.match(active.notifications[0].title, /Cụm sân/);

  const reopenedMock = mockDb(ownedVenue({ status: "CLOSED" }));
  const reopened = await updateVenueStatus(reopenedMock.db, ownerId, venueId, { status: "ACTIVE" });
  assert.equal(reopened.status, "ACTIVE");
  assert.deepEqual(reopenedMock.updates, [{ status: "ACTIVE" }]);
  assert.match(reopenedMock.notifications[0].title, /Cụm sân/);
});

test("owner cannot close or reopen PENDING_REVIEW, INACTIVE, or admin-suspended venues", async () => {
  const pending = mockDb(ownedVenue({ status: "PENDING_REVIEW" }));
  await assert.rejects(
    () => updateVenueStatus(pending.db, ownerId, venueId, { status: "CLOSED" }),
    rejectStatus(409),
  );
  await assert.rejects(
    () => updateVenueStatus(pending.db, ownerId, venueId, { status: "ACTIVE" }),
    rejectStatus(409),
  );

  const rejected = mockDb(ownedVenue({ status: "INACTIVE" }));
  await assert.rejects(
    () => updateVenueStatus(rejected.db, ownerId, venueId, { status: "ACTIVE" }),
    rejectStatus(409),
  );

  const suspended = mockDb(ownedVenue({ status: "CLOSED", suspendedAt: new Date() }));
  await assert.rejects(
    () => updateVenueStatus(suspended.db, ownerId, venueId, { status: "ACTIVE" }),
    rejectStatus(409),
  );
});

test("updateVenueStatus throws 404 when venue is missing or not owned", async () => {
  const missing = mockDb(null);
  await assert.rejects(
    () => updateVenueStatus(missing.db, ownerId, venueId, { status: "CLOSED" }),
    rejectStatus(404),
  );
});
