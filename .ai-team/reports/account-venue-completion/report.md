# Account, profile, team and venue completion

## Outcome

- Branch: `feature/account-venue-completion`, created from local `staging`.
- Status: **Ready for review — local integration verified**. Approved implementation and checks are complete (AC 1–10); SMS recovery is explicitly deferred by the user. On 2026-12-29 the user approved local database testing: actual migrations and 24 database-backed integration checks passed. See `local-validation.md`.
- No commit, push, merge, deployment or dependency installation. After local validation, the user explicitly confirmed migration of the existing backend's configured Neon database on 2026-12-29; `docker exec sportsync-backend-1 npm run db:migrate` completed successfully.
- No changes to existing applied migrations, CI/CD, production configuration, or credentials.

## Delivered behavior

1. Registration requires a unique username and Vietnamese mobile number. Email is optional and stored as null when absent. Usernames are case-normalized and restricted to 3–30 ASCII characters, beginning with a letter; letters, digits and underscores are supported.
2. Login accepts username, local/+84/0084 phone, or legacy email. Existing accounts are not assigned invented usernames. Account menus and owner profiles accommodate email-less accounts.
3. Password change requires the current password, validates the new password, hashes it with the existing bcrypt settings, and atomically increments the account's session version. Signed cookies carry that version; all previous sessions become invalid. Legacy version-zero cookies remain valid until the first password change.
4. Internal terms and privacy pages are linked from registration, the footer, and personal profiles.
5. The first step of creating a team opens the real profile editor. Saving sends the existing profile PATCH before showing team details. Profile confirmation is scoped to the account's draft. Completed teams clear their draft fields and profile confirmation while preserving the account boundary for subsequent teams. The confirmation action guards against repeat submissions.
6. Personal profiles show the existing reputation API's real score and link to event history/appeals, skills, reviews, bookings, transactions, teams, notifications, QR check-in, captain features, SOS, refunds and policies. Existing reputation calculations, review processing and appeal rules are reused, not replaced.
7. `/doi-tac/tong-quan` remains the single owner overview. Its refresh action is replaced with Add venue; venue-dependent cards/navigation are hidden before registration. Direct access to pricing, availability or child-court creation redirects to that overview until a venue exists.
8. Venue registration submits initial courts and the venue in one backend transaction. Valid new venues are immediately ACTIVE. Child-court counts are integer inputs, 1–100 per sport. Administrator suspension and closure states are not overridden by edits.
9. Venue opening/closing times default to 00:00–24:00, Vietnam time. Registration requires them; partial edits validate the combined range. Slot generation clips saved schedules to current venue hours, including a correct next-midnight end at 24:00. Public discovery excludes outside-hours slots; backend direct/team booking checks the same bounds. Venue locks serialize booking against concurrent hours changes.
10. Calendars cover the full 24-hour day, show outside-hours rows as closed/locked, and do not allow manual unlocking outside venue hours. Existing bookings remain visible and are not automatically cancelled.
11. Guest booking creation was removed from the route registry, navigation, action buttons and frontend API helper; its frontend page was deleted. `POST /bookings/guest` is no longer registered. Historical guest booking data, accounting/lifecycle handling and internal legacy regression tests remain intact.

## API changes

| Endpoint | Contract |
| --- | --- |
| `POST /users/signUp` | `{ username, phone, password, email?, displayName?, role? }`; role remains PLAYER or VENUE_OWNER, default PLAYER. Duplicate identity returns 409. |
| `POST /users/signIn` | `{ identifier, password }`; legacy `{ email, password }` remains accepted. |
| `POST /users/changePassword` | Authenticated, trusted-origin `{ currentPassword, newPassword }`; success signs out. Incorrect current password returns 400; concurrent password replacement returns 409. |
| `GET /users/me` | Nullable email; also returns username and phone to the account itself. |
| `POST /courts/venues` | Existing identity/coordinate fields plus required `openTime`, `closeTime`, optional `courts: [{ sportId, count, matchFormats? }]`; saves initial courts atomically, returns ACTIVE venue. |
| `PATCH /courts/venues/:id` | Also accepts venue opening/closing times. Does not requeue approval or override a suspension. |
| `GET /courts/owner` | Court venue includes opening/closing times; slots include `outsideOpeningHours` and derived LOCKED availability. Existing bookings retain BOOKED priority. |
| `POST /bookings/guest` | Removed from registered creation routes. |

Existing middleware supplies authentication, role/ownership checks and trusted-origin validation. Shared code remains compatible with Node and Cloudflare Worker.

## Files changed and reasons

### Backend (paths relative to `apps/backend/`)

| File | Reason |
| --- | --- |
| `src/db/schema/users.ts` | Nullable email, unique username, session version. |
| `src/db/schema/venues.ts` | Venue opening/closing time defaults. |
| `src/db/migrations/0003_account_venue_completion.sql` | New schema migration plus canonicalization of existing phones. |
| `src/db/migrations/meta/_journal.json` | Register new migration. |
| `src/db/migrations/meta/0003_snapshot.json` | Regenerated schema snapshot. |
| `src/modules/auth/auth.phone.ts` | Shared Vietnamese phone normalization. |
| `src/modules/auth/auth.schema.ts` | Signup/login identity and password-change validation. |
| `src/modules/auth/auth.repository.ts` | Identity lookup, username persistence, conditional password/session update. |
| `src/modules/auth/auth.service.ts` | New identities, versioned sessions, password-change service. |
| `src/modules/auth/auth.controller.ts` | Versioned cookies and password-change handler. |
| `src/modules/auth/auth.routes.ts` | Protected password-change endpoint. |
| `src/middlewares/auth.ts` | Reject old session versions, project safe account fields. |
| `src/types.ts` | Nullable email and safe username/phone fields. |
| `src/modules/courts/courts.schema.ts` | Venue hours/count validation, normalized owner phone, 24:00 schedule support. |
| `src/modules/courts/courts.repository.ts` | Auto-approved registration, venue hours projections, derived locks, preserve moderation states. |
| `src/modules/courts/courts.service.ts` | Atomic registration, hours validation and schedule bounds. |
| `src/modules/courts/venue-hours.ts` | Shared Vietnam-time availability checks and SQL predicate. |
| `src/modules/direct-bookings/direct-bookings.repository.ts` | Reject outside-hours slots and lock venue during booking. |
| `src/modules/matches/matches.repository.ts` | Same bounds for team creation and slot discovery. |
| `src/modules/matches/matches.routes.ts` | Remove guest creation route. |
| `src/modules/public-venues/public-venues.repository.ts` | Exclude outside-hours availability in public listings/detail. |
| `test/account-venue-completion.test.mjs` | New identity, password, session, atomic registration, hours and removed-route coverage. |
| `test/app.test.mjs` | Signup fixtures include required username/mobile. |
| `test/court-schedule-unit.test.mjs` | Realistic hours projections, schedule clipping and full-day generation coverage. |
| `test/direct-venue-booking.test.mjs` | Realistic hours projections and deterministic future fixtures. |
| `test/slot-lock.test.mjs` | Same fixture updates for safe unlocking. |
| `test/venue-approval.test.mjs` | Assert auto-approval and moderation-preserving edits instead of old manual-review behavior. |
| `test/users-profile-baseline-migration.test.mjs` | Validate new migration metadata and nullable email/schema fields. |
| `test-local/account-venue.integration.mjs` | Opt-in real PostgreSQL migration/API tests and isolated local UI; never reads `.env` or environment DATABASE_URL. |

Schema generation used a temporary offline Drizzle config with no credential loading or database connection; that temporary file was removed.

### Frontend (paths relative to `apps/frontend/`)

| File | Reason |
| --- | --- |
| `src/App.tsx` | Always-available policy links and guard venue-only routes. |
| `src/lib/auth-api.ts` | Username/mobile login, optional signup email, nullable account fields, password change. |
| `src/lib/courts-api.ts` | Venue hours/count payloads, outside-hours flag, nullable account/owner email. |
| `src/lib/create-team-draft.ts` | Account-scoped profile confirmation and safe reset between teams. |
| `src/lib/matches-api.ts` | Remove guest creation API/type. |
| `src/lib/admin-api.ts` | Correct nullable email/owner-email contracts. |
| `src/lib/player-community-api.ts` | Correct nullable reputation account email. |
| `src/lib/revenue-api.ts` | Correct nullable owner-email contract. |
| `src/pages/public/SignUp.tsx` | Username, optional email, canonical mobile validation and legal links. |
| `src/pages/public/SignIn.tsx` | Text identifier input accepts username/mobile/email. |
| `src/pages/public/ChangePassword.tsx` | Real password-change form and sign-in-again state. |
| `src/pages/public/TermsOfUse.tsx` | Internal terms page. |
| `src/pages/public/PrivacyPolicy.tsx` | Internal privacy page. |
| `src/pages/public/routes-a.ts` | Register password-change and policy routes. |
| `src/pages/public/CreateTeamGuard.tsx` | Account-bound drafts and player-role gate. |
| `src/pages/public/CreateTeamStep1TeamDetails.tsx` | Save profile before team details. |
| `src/pages/public/CreateTeamStep4Confirmation.tsx` | Guard repeated confirmation. |
| `src/pages/player/PlayerEditProfile.tsx` | Reusable save-and-continue profile flow; remove stale no-reviews claim. |
| `src/pages/player/PlayerProfile.tsx` | Real reputation score and full personal-feature navigation. |
| `src/pages/partner/PartnerOverview.tsx` | Add venue action and venue-less empty state. |
| `src/pages/partner/VenueSetupGuard.tsx` | Redirect direct venue-tool URLs until a venue is registered; preserve error/retry states. |
| `src/pages/partner/PartnerVenueComplexDetails.tsx` | Opening/closing fields, integer counts, atomic request and auto-approval messages. |
| `src/pages/partner/PartnerAvailabilityMaintenance.tsx` | 24-hour calendar, closed rows, outside-hours restrictions and venue-hour summaries. |
| `src/pages/partner/PartnerOwnerProfile.tsx` | Username/optional-email display, password navigation, required normalized phone. |
| `src/pages/partner/PartnerAddVenue.tsx` | Remove guest action and hide pricing without a venue. |
| `src/pages/partner/PartnerBookingManagement.tsx` | Remove guest creation action and hide venue-only tools before registration. |
| `src/pages/partner/PartnerRevenueReconciliation.tsx` | Remove guest creation action, retain accounting history. |
| `src/pages/partner/routes.ts` | Remove guest creation page registration. |
| `src/pages/partner/PartnerBookVenueForGuest.tsx` | Deleted the removed creation screen. |
| `src/pages/states/PartnerBookingRecorded.tsx` | Correct legacy navigation to booking management. |
| `src/ui/components/AppHeader/AppHeader.tsx` | Remove guest item, conditionally show venue tools and update immediately after registration. |
| `src/ui/components/AccountMenu/AccountMenu.tsx` | Email-less account label and password-change navigation. |
| `src/pages/admin/AdminPlayers.tsx` | Explicit display for accounts without email. |
| `src/pages/admin/AdminTrustScore.tsx` | Same null-safe identity display. |
| `src/pages/admin/AdminPartnerVenues.tsx` | Same null-safe owner email display. |
| `src/pages/admin/AdminPartnerApproval.tsx` | Same null-safe legacy approval display. |
| `src/pages/admin/AdminRevenueReconciliation.tsx` | Same null-safe accounting display. |

Root `README.md` documents the new behavior, migration requirements and deferred recovery. This report and `acceptance-criteria.md` record scope and verification.

## Verification — actual results

| Command / check | Result |
| --- | --- |
| Backend `npm run lint` | PASS. |
| Backend `npm test` (includes `npm run build`) | PASS, **175/175**, zero skipped or failed. |
| `node test-local/account-venue.integration.mjs 55116` on disposable PostgreSQL 18 | PASS, **24/24** actual migration/database-backed integration checks; no API/database mocks. |
| Frontend `npm run typecheck` | PASS. |
| Frontend `npm run lint` | PASS. |
| Frontend `npm run build` | PASS, Vite production build. |
| Backend `npm exec -- wrangler deploy --dry-run --env staging` after rebuilding | PASS; no deployment. CLI recommendation/update banner only. |
| `git -c core.whitespace=cr-at-eol -c core.safecrlf=false diff --check` | PASS. |
| Frontend search for removed guest route/helper/page references | No matches. |

Earlier test runs failed because of old signup fixtures, missing hours in mocks, the former manual-approval expectations and a hardcoded migration count. Those fixtures/assertions were updated to the approved contract; hours-boundary and removed-route tests were added. The final test run is fully green. Scheduled-job error messages in test output are expected assertions of failure isolation, not failing tests.

### Browser checks

Public-page checks against the local production preview:
- Registration form is HTML-valid with email empty; email is not required, username is required, legal links point to internal routes. No account was submitted.
- Terms and privacy routes render their headings and titles.
- Login identifier input is text, allowing mobile/username.
- Password-change page renders.

**Fixture-only UI checks**, with all API fetches replaced in the test tab (not real database/API integration):
- Create-team entry shows profile editing first; saving issues one profile PATCH, then shows team details. The draft includes account ID and profile confirmation.
- Owner overview with no venues shows Add venue and no pricing/calendar/guest creation actions.
- Direct navigation to the pricing URL with a venue-less owner fixture redirects to `/doi-tac/tong-quan`.
- Registration defaults are 00:00 and 24:00; child count is a numeric input.
- Registration with three child courts sends one venue POST containing the court group and hours, and zero separate child-creation POSTs. After the fixture response/reload, pricing and availability actions appear.
- For a fixture venue open 08:00–22:00, the day calendar includes 00:00 and 23:00 and shows ten closed/locked hourly rows.

## Review and remaining actions

Self-review found no unresolved Critical/High issue in the changed code. This is not an independent QA sign-off.

Before release:
1. **Apply migrations to any additional databases only after explicit authorization and target verification.** Local migration/API tests passed, followed by the user's explicit authorization for the existing configured Neon database. That migration succeeded; the five required columns/nullability settings were verified, `/api/health/ready` reports connected, and a synthetic invalid login returns 401 instead of the previous missing-column 500. Real customer credentials and deployed full user journeys were not tested. Details are in `local-validation.md`.
2. Canonicalizing legacy phones can reveal two accounts with the same mobile in different formats. The unique constraint deliberately aborts instead of silently assigning that number; reconcile account ownership first.
3. Existing accounts without usernames retain email/phone login. Previously pending/rejected/suspended venues are not bulk-approved; new registrations are auto-approved. Existing custom schedules remain intact and are clipped to venue hours.
4. Existing bookings are not cancelled when hours change. Owner/admin/player dashboards remain distinct by role; the unified overview requirement was applied to the owner portal.
5. Product/legal review is needed for the internal policy text.
6. **SMS recovery remains the user's follow-up.** No provider, OTP generation, SMS delivery or recovery API was implemented. The old recovery screens were left unchanged and are not a working reset flow.
