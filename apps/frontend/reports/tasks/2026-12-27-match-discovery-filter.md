# Frontend open-match filter by sport and date

Extended `getOpenMatches(filter, signal)` in `src/lib/matches-api.ts` to send `sport` and `date` query values and validate the new `OpenMatch` fields. Added a filter panel to the "Đội đang tìm thêm người" section of `ExploreTeams` (`/kham-pha-doi`): sport chips (Tất cả + 3 môn), a date input with `min` today and default today, "Tất cả ngày", and "Xóa bộ lọc". The list reloads when sport, date or revision changes. Cards and SOS cards show sport badge, team name (fallback short id), location, player counts, play type and level. Empty filtered state offers "Xóa bộ lọc". No route change.

Checks: `npm run typecheck` pass, `npm run lint` pass, `npm run build` pass. The new filter UI was not viewed in a browser. Branch: `feat/match-management`. Full report: `.reports/features/match-discovery-filter/report.md`.
