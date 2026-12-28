# Admin operations acceptance criteria

- AC1: Every `/admin/*` API requires an active signed session with role `ADMIN`, and every state-changing route requires a trusted `Origin`.
- AC2: `/quan-tri/*` frontend routes require an `ADMIN` session; other accounts are blocked.
- AC3: Admin overview shows real counts for active players, open teams, today's paid amount, pending reports, pending venues, disputed statements and refunds needing reconciliation.
- AC4: Admin can search, lock and unlock PLAYER accounts with a mandatory audit note.
- AC5: Admin can search teams, hide a team from public discovery with a note, and restore it; hidden teams are excluded from open match discovery without cancelling bookings.
- AC6: Admin can search payments and refunds, open refund details by match, and request or resolve refund reconciliation without creating a new refund.
- AC7: Admin can review pending reputation appeals, accept with a reversing reputation event, or reject with a mandatory note.
- AC8: Admin can search reviews and hide or approve them with a note.
- AC9: Admin can filter violation reports, move pending reports to verification, and close reports with a mandatory note; authenticated users can submit reports.
- AC10: Admin can list venues by status, search venues, suspend an ACTIVE venue with a note, and restore a suspended venue.
- AC11: Admin can load settings, save a draft, apply validated settings with a note, and activate a maintenance window with a note.
- AC12: Database changes are additive only and are covered by migration `0010_common_justin_hammer.sql`.
