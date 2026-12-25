# Courts API: Postman walkthrough

This walkthrough uses a **development database only**. The court endpoints are mounted at `/courts` and require a signed-in `VENUE_OWNER` account. Sign-up itself always creates a `PLAYER`, so the fixture SQL promotes the test account and creates its venue and sport.

## 1. Check the local API

Start the backend with `npm run dev:node`. In Postman, send `GET {{baseUrl}}/health/ready`. Continue when it returns `200` and `{"status":"ok","database":"connected"}`. `baseUrl` should be `http://localhost:3000` unless your server uses another port.

## 2. Create the account

Send `POST {{baseUrl}}/users/signUp` with `Content-Type: application/json`:

```json
{
  "email": "courts.owner@sportsync.test",
  "password": "PostmanTest@2026"
}
```

Expect `201`. Postman should store the `sportsync_session` cookie automatically. The returned user role is `PLAYER` at this point. If you already registered this address, continue with sign-in instead of signing up again.

## 3. Create the venue and sport fixture

Run [`courts-test-data.sql`](courts-test-data.sql) against the same development database used by the API. It promotes the test account to `VENUE_OWNER`, creates an active and an inactive test sport, and creates one venue. The final query returns `owner_user_id`, `venue_id`, `sport_id`, and `inactive_sport_id`; copy the IDs into your Postman environment as `venueId`, `sportId`, and `inactiveSportId`.

Do not run this SQL against production. To use another email, change both occurrences of `courts.owner@sportsync.test` in the SQL and the Postman request body.

## 4. Sign in as the venue owner

Send `POST {{baseUrl}}/users/signIn` using the same email and password as step 2. Expect `200`. This refreshes the session cookie after the account role change. Keep Postman’s cookie jar enabled.

## 5. Create a court

Send `POST {{baseUrl}}/courts`:

```json
{
  "venueId": "{{venueId}}",
  "sportId": "{{sportId}}",
  "name": "Badminton Court A",
  "surfaceType": "Wood",
  "status": "ACTIVE"
}
```

Expect `201` with the court under `data`. Copy `data.id` into the `courtId` environment variable. `status` defaults to `ACTIVE`, so it can be omitted.

## 6. Add availability slots

Send `POST {{baseUrl}}/courts/{{courtId}}/slots`:

```json
{
  "slots": [
    {
      "startsAt": "2027-01-10T08:00:00+07:00",
      "endsAt": "2027-01-10T09:00:00+07:00",
      "price": 250000
    },
    {
      "startsAt": "2027-01-10T09:00:00+07:00",
      "endsAt": "2027-01-10T10:00:00+07:00",
      "price": 250000
    }
  ]
}
```

Expect `201` and two slot records. Adjacent slots are valid. Save the response if you want to compare slot IDs later.

## 7. Verify the owner view

Send `GET {{baseUrl}}/courts/owner`. Expect `200` with the new court, venue, sport, and both slots. Each unbooked slot should have `availability: "AVAILABLE"` and `booking: null`.

## 8. Check validation and access errors

Run these after the successful requests. Each should return the listed status:

| Request variation | Expected |
|---|---:|
| `GET /courts/owner` with no session cookie | 401 |
| Sign in as a `PLAYER`, then `GET /courts/owner` | 403 |
| Create a court with `name: ""` | 400 |
| Create a court with a random valid UUID as `venueId` | 404 |
| Create a court with `sportId: {{inactiveSportId}}` | 400 |
| Add slots with `endsAt` equal to or earlier than `startsAt` | 400 |
| Add two overlapping slots in the same request | 409 |
| Add a slot overlapping one already created in step 6 | 409 |
| Add slots using a random valid UUID as `courtId` | 404 |

For the overlap checks, use a date/time that intersects `2027-01-10T08:00:00+07:00` to `10:00:00+07:00`. If an error differs, keep the response body and status for diagnosis; the API returns JSON errors.

## Postman variables

Create these collection or environment variables:

| Variable | Initial value |
|---|---|
| `baseUrl` | `http://localhost:3000` |
| `venueId` | value returned by the SQL fixture |
| `sportId` | value returned by the SQL fixture |
| `inactiveSportId` | value returned by the SQL fixture |
| `courtId` | value returned by `POST /courts` |
