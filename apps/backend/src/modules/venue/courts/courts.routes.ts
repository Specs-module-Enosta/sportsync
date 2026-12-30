import { Hono } from "hono";
import { requireAuth } from "../../../middlewares/auth.js";
import { requireTrustedOrigin } from "../../../middlewares/trusted-origin.js";
import type { AppEnv } from "../../../types.js";
import {
  deleteCourt,
  deleteVenue,
  getActiveSports,
  getOwnerCourts,
  getOwnerProfile,
  getOwnerVenues,
  getCourtSchedule,
  patchCourt,
  patchCourtPricing,
  patchCourtSlot,
  patchOwnerProfile,
  patchVenue,
  patchVenueStatus,
  postVenue,
  postVenueImage,
  postResolveVenueLocation,
  postAutoGenerateWeekSlots,
  postCourt,
  postCourtSlots,
  postEnsureOwnerWeekSlots,
  postLockCourtSlot,
  postRemoveCourtSlot,
  postUnlockCourtSlot,
  putCourtSchedule,
} from "./courts.controller.js";

export const courtsRoutes = new Hono<AppEnv>();
const requireVenueOwner = async (c: Parameters<typeof requireAuth>[0], next: () => Promise<void>) => {
  if (c.get("authUser").role !== "VENUE_OWNER") return c.json({ error: "Forbidden" }, 403);
  await next();
};

courtsRoutes.use("*", requireAuth, requireVenueOwner, requireTrustedOrigin);
courtsRoutes.get("/owner-profile", getOwnerProfile);
courtsRoutes.patch("/owner-profile", patchOwnerProfile);
courtsRoutes.get("/sports", getActiveSports);
courtsRoutes.get("/venues", getOwnerVenues);
courtsRoutes.post("/location/resolve", postResolveVenueLocation);
courtsRoutes.post("/venues", postVenue);
  courtsRoutes.post("/venues/:venueId/image", postVenueImage);
courtsRoutes.patch("/venues/:venueId", patchVenue);
courtsRoutes.patch("/venues/:venueId/status", patchVenueStatus);
courtsRoutes.delete("/venues/:venueId", deleteVenue);
courtsRoutes.get("/owner", getOwnerCourts);
courtsRoutes.post("/slots/ensure-week", postEnsureOwnerWeekSlots);
courtsRoutes.post("/", postCourt);
courtsRoutes.patch("/:courtId", patchCourt);
courtsRoutes.delete("/:courtId", deleteCourt);
courtsRoutes.get("/:courtId/schedule", getCourtSchedule);
courtsRoutes.put("/:courtId/schedule", putCourtSchedule);
courtsRoutes.patch("/:courtId/pricing", patchCourtPricing);
courtsRoutes.post("/:courtId/slots", postCourtSlots);
courtsRoutes.post("/:courtId/slots/auto-week", postAutoGenerateWeekSlots);
courtsRoutes.patch("/:courtId/slots/:slotId", patchCourtSlot);
courtsRoutes.post("/:courtId/slots/:slotId/remove", postRemoveCourtSlot);
courtsRoutes.post("/:courtId/slots/:slotId/lock", postLockCourtSlot);
courtsRoutes.post("/:courtId/slots/:slotId/unlock", postUnlockCourtSlot);
