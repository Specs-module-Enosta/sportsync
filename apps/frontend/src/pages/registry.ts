import type { PageRoute } from "./types";
import { routes as publicA } from "./public/routes-a";
import { routes as publicB } from "./public/routes-b";
import { routes as player } from "./player/routes";
import { routes as partner } from "./partner/routes";
import { routes as admin } from "./admin/routes";
import { routes as states } from "./states/routes";

export interface RouteGroup {
  id: string;
  title: string;
  routes: PageRoute[];
}

export const routeGroups: RouteGroup[] = [
  { id: "public", title: "Public Website", routes: [...publicA, ...publicB] },
  { id: "player", title: "Người chơi & chủ kèo", routes: player },
  { id: "partner", title: "Cổng Đối tác", routes: partner },
  { id: "admin", title: "Cổng Quản trị", routes: admin },
  { id: "states", title: "Trạng thái & hộp thoại", routes: states },
];

export const allRoutes: PageRoute[] = routeGroups.flatMap((g) => g.routes);
