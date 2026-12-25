-- Run this in the development database after signing up in Postman.
-- The account email must match courts.owner@sportsync.test, or update it below.
-- This fixture is repeatable: it reuses the sport and venue when present.

UPDATE users
SET role = 'VENUE_OWNER'
WHERE email = 'courts.owner@sportsync.test';

INSERT INTO sports (code, name, is_active)
VALUES ('POSTMAN_BADMINTON', 'Postman Badminton', true)
ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, is_active = true;

INSERT INTO sports (code, name, is_active)
VALUES ('POSTMAN_INACTIVE', 'Postman Inactive Sport', false)
ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, is_active = false;

INSERT INTO venues (owner_user_id, name, address, area_name, city, status)
SELECT u.id, 'Postman Test Sports Hall', '123 Sample Street', 'Hai Chau', 'Da Nang', 'ACTIVE'
FROM users u
WHERE u.email = 'courts.owner@sportsync.test'
  AND NOT EXISTS (
    SELECT 1 FROM venues v
    WHERE v.owner_user_id = u.id AND v.name = 'Postman Test Sports Hall'
  );

-- Copy these IDs to the Postman environment. Run this query after the fixture.
SELECT
  u.id AS owner_user_id,
  v.id AS venue_id,
  s.id AS sport_id,
  inactive.id AS inactive_sport_id
FROM users u
JOIN venues v ON v.owner_user_id = u.id AND v.name = 'Postman Test Sports Hall'
CROSS JOIN sports s
CROSS JOIN sports inactive
WHERE u.email = 'courts.owner@sportsync.test'
  AND s.code = 'POSTMAN_BADMINTON'
  AND inactive.code = 'POSTMAN_INACTIVE';
