# Player (user role) operations acceptance criteria

- AC1: Every `/players/*` API requires an active signed session with role `PLAYER`, and every state-changing route requires a trusted `Origin`.
- AC2: Player overview shows real profile name, ready-to-play state (toggle saves), Trust Score and 30-day delta, upcoming teams, skills and pending review count.
- AC3: My Teams lists the player's real teams with tabs and counts (upcoming, joined, unpaid, hosted, needs review, completed, cancelled) and links to details, management and transactions.
- AC4: Match history shows real totals, attendance rate, Trust Score, pending reviews and history rows (attendance, payment and refund summary), with status and sport filters.
- AC5: Sport skill levels load all active sports with self-assessed level, last update time and peer assessment summary; saving a 1-4 level updates `player_sport_profiles`.
- AC6: Team captain management shows the real hosted team (status, schedule, venue, participants, price, deposit) and links to waitlist, check-in, SOS and refund pages.
- AC7: Captain check-in page shows a short-lived signed code for the hosted team, a live countdown and refresh, plus real attendance status of active members.
- AC8: Player check-in page lists the player's active teams, accepts the captain code, verifies it server-side and saves attendance `PRESENT`; it rejects bad or expired codes and closed windows.
- AC9: Waitlist management shows active members, waitlisted players and withdrawn/removed players of the hosted team; the captain can remove a waitlisted entry. A full OPEN team accepts waitlist joins (`WAITLISTED` position) and the player can leave the waitlist.
- AC10: Refund status page shows the hosted team's real refunds per member with total, pending and failed counts and status labels.
- AC11: SOS page lets a captain pick an OPEN hosted team, choose needed players, radius (2/5/10 km), see a preview, create an SOS request, list open/closed requests and close an open request.
- AC12: Venue booking status page shows the player's real court bookings with status, timeline, venue/court, time, price, payment fields and next actions.
- AC13: Existing flows are unchanged: normal team join, withdraw and payment rules keep working, and all static sample data is removed from the wired player pages.
- AC14: Database changes are additive only; the new table `urgent_player_requests` is covered by migration `0012_pale_tiger_shark.sql`.
- AC15: Backend and frontend checks pass; the report file is written.
