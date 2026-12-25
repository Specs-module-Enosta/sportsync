# Firebase web push setup

The frontend uses Firebase Messaging for browser tokens and foreground messages. The service worker is served from `/firebase-messaging-sw.js` at the application root and handles background delivery and same-origin notification clicks. Push permission is requested only after the signed-in user presses **Bật thông báo** in the bell menu.

## Firebase console

1. Open the Firebase project `sport-sync-2f773` and enable Firebase Cloud Messaging.
2. In **Project settings → Cloud Messaging → Web configuration**, create a Web Push certificate key pair and copy the public VAPID key.
3. Use the Web app's public config values below. Keep service-account keys out of this repository and out of all `VITE_*` variables.

## Frontend environment

Add these variables to `.env.local` for local development and to the Vercel Preview/Production project settings for deployed sites:

```env
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_FIREBASE_MEASUREMENT_ID=
VITE_FIREBASE_VAPID_KEY=
```

The web app config is public Firebase client configuration. The VAPID public key is also public; never configure a VAPID private key in the frontend. Restart Vite after editing `.env.local`.

The FCM service worker imports the Firebase Messaging compat scripts from Google's Firebase CDN at the SDK version installed by this project and receives the public app config from the registration URL. This keeps the root-scope worker compatible with the built Vite app.

## Requirements and verification

Web push requires HTTPS in deployed environments; `localhost` is allowed for development. Sign in, open the notification bell and explicitly enable notifications. Verify the browser permission and the success state. Trigger a real existing booking/match event, then check both the in-app notification history and the browser notification while the page is in the background. Clicking the browser notification should open the matching same-origin app area.

Denied permission does not block the app. Allow notifications in the browser's site settings and reload to enable them later. Signing out deactivates the current browser token when Firebase is available. When another account signs in on the same browser, token registration associates that device with the new authenticated account.

Backend service-account configuration, database migration, delivery behavior and Cloudflare setup are documented in `sportsync-backend/docs/web-push-fcm.md` in the backend repository.
