# Paid SOS posting acceptance criteria

1. A team appears in "Đội đang tìm thêm người" once the captain's deposit is paid and the team is OPEN, still joinable and not full. The default discovery view includes all upcoming dates; date filters remain optional.
2. An admin can save a draft and apply an SOS posting fee through existing platform settings; the default is 10,000 VND. Applied changes affect only future posts. The captain sees the current fee, confirms it before posting, and the successful charge appears in wallet history.
3. POST /players/sos enforces authenticated PLAYER role, captain ownership, eligible OPEN team, deadline, no existing OPEN SOS, and sufficient wallet balance. Debit and SOS insertion commit or roll back together; concurrent duplicate posts charge at most once.
4. Insufficient funds, duplicate posts, ineligible teams and failed insertions never charge the captain. Closing a posted SOS does not refund the fee; reposting after close incurs a fresh fee.
5. Relevant backend tests cover authorization, atomicity, duplicate and insufficient funds, settings validation and Node/Worker parity. The new additive migration is written and checked but not applied without explicit authorization.
