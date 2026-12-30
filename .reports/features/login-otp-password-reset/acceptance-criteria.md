# Acceptance criteria: JWT login, email OTP, and password recovery

1. **JWT login**
   - Given valid credentials, when a user signs in or completes signup, then the backend returns an HS256 bearer access token and an HttpOnly session cookie.
   - Given a valid bearer JWT or a legacy signed session cookie, when an authenticated API request arrives, then the backend verifies the signature, expiry, active user, and auth version in both Node and Worker runtimes.
   - When the user signs out or changes the password, then previous auth-version tokens are rejected.

2. **Signup email verification**
   - Given an email address and configured mail sender, when a user requests signup verification, then a six-digit OTP email is sent without returning or logging the code.
   - Given an unexpired, unused matching OTP, when signup is submitted, then the account and personal wallet are created transactionally and the response includes a bearer JWT.
   - Given a missing, invalid, expired, used, or over-attempted OTP, when signup is submitted, then no account is created.
   - OTPs expire after 10 minutes, permit at most five verification attempts, and can be re-sent no more than once per minute for the same email and flow.

3. **Forgot password**
   - Given an email address, when reset is requested, then the response does not disclose whether an active account exists; an OTP is sent only for an active account.
   - Given a valid reset OTP and new password, when reset is submitted, then the OTP is consumed, the password is re-hashed, and previous sessions are invalidated.
   - Given an invalid, expired, used, or over-attempted OTP, when reset is submitted, then the password remains unchanged.

4. **Login/signup UI**
   - The sign-in page links to a functional forgot-password flow, and signup guides users through email OTP verification.
   - Loading, success, and error states are shown for auth requests.
   - The shared support footer is not rendered on `/dang-nhap` and `/dang-ky`; it remains on other non-admin routes.

5. **Operations and compatibility**
   - OTP state uses an additive migration and OTP delivery uses Resend configuration from backend-only environment values.
   - Auth input validation and origin checks remain active in Node and Worker handlers.
   - The migration is not applied to any database as part of this task.
