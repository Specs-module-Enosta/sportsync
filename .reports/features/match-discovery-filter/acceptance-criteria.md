# Acceptance Criteria: Find matches by sport and date

- **Type:** Feature
- **Scope:** Full-stack (BE `apps/backend`, FE `apps/frontend`)
- **Slug:** `match-discovery-filter`
- **Date:** `2026-12-27`

## Scope

Add a sport + date filter to open match discovery (`GET /matches`) and to the "Đội đang tìm thêm người" section of `/kham-pha-doi` (`ExploreTeams`). Venue search by sport + date already exists in `PartnerVenues` and is not changed. Signed-in players only (guest pages are not changed).

## Non-goals

- No new frontend route.
- No guest/public open-match API.
- No database migration or index change.
- No change to match creation, joining or payment flows.

## Acceptance Criteria

| # | Given / When / Then | Status |
|---|---|---|
| AC1 | Given `GET /matches` with no query, when called, then response matches the old filter (open, future cutoff, not hidden, free places, up to 100) and adds the new display fields. | Done |
| AC2 | Given `GET /matches?sport=BADMINTON`, when called, then only open matches whose sport code is `BADMINTON` are returned. | Done |
| AC3 | Given `GET /matches?date=YYYY-MM-DD`, when called, then only open matches whose `startsAt` is inside that Vietnam (UTC+7) calendar day are returned. | Done |
| AC4 | Given `GET /matches` with an unknown key, a repeated key, an unknown sport or an invalid date, when called, then the API returns 400 `{error:"Invalid query"}` before database access. | Done |
| AC5 | Given the match list response, when read by the frontend, then each item has `sportCode`, `sportName`, `teamName`, `locationName`, `locationAddress`, `playType`, `level`, `minPlayers`, `maxPlayers`, `filledPlayers`. | Done |
| AC6 | Given `/kham-pha-doi`, when the user picks a sport and/or a date, then the open-match list reloads with `sport` and `date` query values; "Tất cả ngày" removes the date filter; "Xóa bộ lọc" resets both. | Done (not viewed in browser) |
| AC7 | Given the filter result is loading, empty or failed, when shown, then loading text, empty text and error with "Thử lại" appear; empty filtered state offers "Xóa bộ lọc". | Done (not viewed in browser) |
| AC8 | Given the date input, when the user opens it, then dates before today (Vietnam date) cannot be selected; default date is today. | Done (not viewed in browser) |
| AC9 | Given an open-match card, when shown, then it displays sport badge, team name (or short id fallback), location, time, player counts, play type and level. | Done (not viewed in browser) |
| AC10 | Given API docs, when read, then `docs/match-payment.md` documents the new query and response fields. | Done |
| AC11 | Given backend/frontend checks, when run, then BE lint/build and focused BE tests pass, and FE typecheck/lint/build pass. | Done |

## Edge cases

- Sport filter and date filter are independent; one can be used without the other.
- Date boundary uses `vietnamDay` (UTC+7), so the UTC day differs from the Vietnam day.
- `teamName` can be empty; UI falls back to `Đội #<first 8 chars of id>`.
- The SOS section uses the same filtered list (first 3 items).
