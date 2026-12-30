# Authentication

## Session tokens

`POST /users/signIn` and `POST /users/signUp` return an HS256 JWT in `accessToken`
with `tokenType: "Bearer"`. Requests can authenticate with
`Authorization: Bearer <accessToken>`. The same JWT is also stored in the
`sportsync_session` HttpOnly cookie for the existing browser API clients.

Tokens expire after seven days. Their `authVersion` is checked against the
current user record on authenticated requests. Signing out or changing a
password increments that version, invalidating previously issued tokens.

## Email OTP

Configure these backend environment values:

- `RESEND_API_KEY`: Resend API key. Keep it in the runtime secret store.
- `EMAIL_FROM`: sender address verified with Resend.
- `AUTH_SECRET`: at least 32 characters; used for JWT signing and keyed OTP hashes.

The sender must be configured before email OTP requests can be sent. Example
Cloudflare setup (replace the sender with your verified domain):

```powershell
npx wrangler secret put RESEND_API_KEY --env staging
npx wrangler secret put EMAIL_FROM --env staging
```

Use the corresponding `--env production` settings for production. Do not put
provider keys in frontend variables.

| Endpoint | Request | Result |
|---|---|---|
| `POST /users/sendSignUpOtp` | `{ "email": "player@example.com" }` | Sends a six-digit signup OTP; valid for 10 minutes. |
| `POST /users/signUp` | Existing registration fields plus `verificationCode` | Creates the account only after consuming a valid OTP; responds with user and bearer JWT. |
| `POST /users/forgotPassword` | `{ "email": "player@example.com" }` | Sends a reset OTP for an active or `RESET_REQUIRED` account. Unknown accounts, cooldowns and provider failures receive the same generic response. |
| `POST /users/resetPassword` | `{ "email": "...", "code": "123456", "newPassword": "..." }` | Consumes the OTP, updates the password, activates verified `RESET_REQUIRED` accounts and invalidates prior sessions. |

OTP codes are stored as keyed hashes, expire after 10 minutes, allow at most
five verification attempts, and can be re-sent no more than once per minute
per email and flow. Failed email delivery rolls back the replacement code.
These state-changing endpoints require a trusted `Origin`.

The additive migration `0013_auth_email_otp.sql` creates the OTP challenge
table. Apply migrations through the normal deployment workflow; do not run
`db:migrate` against an environment without confirming its target. If the older
password-recovery migration `0015_slim_slyde.sql` is pending, it checks for
existing OTP tables and auth-version columns before adding them.
