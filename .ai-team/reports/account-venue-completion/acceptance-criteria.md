# Account and venue completion

Branch: `feature/account-venue-completion`, based on local `staging`.

## Approved scope
1. Given a new account, registration requires a unique username and phone; email is optional. Login accepts username, normalized phone, or an existing email with a password.
2. Given an authenticated account, changing password requires the current password and a valid new password; old sessions must no longer authenticate.
3. Given registration or a profile, terms and privacy links open internal pages. Policy text needs product/legal review before release.
4. Given the create-team flow, the user can save their personal profile and continue without losing the team draft.
5. Given the player profile, real reputation data and links to existing profile-related features are visible. Existing score rules are preserved.
6. Given a venue owner, there is a single canonical overview; its refresh action becomes Add venue. Availability/pricing links are hidden until a venue exists.
7. Given venue registration, the owner enters integer child-court counts and venue opening/closing times (default 00:00–24:00). Venue and initial courts are saved atomically and automatically approved. Administrator suspensions remain enforced.
8. Given slots outside venue opening hours, the calendar marks them unavailable, slot creation/generation respects the venue hours, and backend booking rejects them.
9. Given the removed book-on-behalf feature, navigation and the creation endpoint no longer offer it; existing booking history remains intact.
10. Relevant backend tests, frontend typecheck/lint/build, and Worker dry-run are run and actual outcomes recorded.

## Blocker
SMS password recovery is explicitly deferred by the user ("cứ chừa ra đó tôi làm sau"). Do not integrate a provider or claim recovery is complete. Existing recovery mockups are not a working recovery flow.

## Safety
No applied migrations, CI/CD, production configuration, credentials, deployment, merge or push are changed. New schema changes require a new migration; do not apply it without permission.

2026-12-29: user approved migration/integration testing on a disposable **local** database only. This does not authorize applying migrations to the original backend container's database, staging or production.

Subsequently, after the remote Neon target was disclosed, the user explicitly authorized migration on the database currently configured in Docker ("đang cấu hình"). That specific migration was applied successfully and verified; this is not authorization to migrate additional environments.
