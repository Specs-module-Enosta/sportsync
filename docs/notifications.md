# Notification Center

Sport Sync stores notification history in PostgreSQL. Business workflows write through `apps/backend/src/modules/notifications/notifications.service.ts` inside their business transaction. The notification API scopes every read and update to the authenticated user and returns a cursor-paginated newest-first list plus an unread count.

The bell refreshes on open, when the page becomes visible, and every 30 seconds while visible. It also refreshes after foreground FCM messages and broadcasts read-state changes across tabs. Foreground FCM messages do not show a toast or browser popup. The service worker displays background pushes and opens the same-origin target stored with the notification.

## Firebase configuration

The existing Firebase project is used for web messaging. Set these Vite variables in the frontend deployment environment:

- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_FIREBASE_MEASUREMENT_ID` (optional)
- `VITE_FIREBASE_VAPID_KEY`

Set these backend secrets in each Cloudflare Worker environment (`staging` and `production`):

- `FIREBASE_PROJECT_ID`
- `FIREBASE_CLIENT_EMAIL`
- `FIREBASE_PRIVATE_KEY`

The worker signs a service-account JWT with Web Crypto and sends messages through the Firebase Cloud Messaging HTTP v1 API. This keeps the existing sender compatible with Cloudflare Workers without adding a Node-only Admin SDK. Never put the service-account private key in frontend variables or source control.

The FCM worker cron runs every minute. FCM is an optional delivery channel: notifications remain in PostgreSQL if browser permission is denied, no token is registered, or Firebase delivery fails. Financial push bodies are generic; transaction details remain inside the authenticated app.

Production web push requires HTTPS, a valid VAPID key, the root-scoped `/firebase-messaging-sw.js` service worker, matching Firebase project settings, and the frontend origin in backend CORS configuration. Localhost is supported for development.

## Database rollout

`0003_notification_center.sql` adds notification category/entity/target/deduplication metadata and indexes without replacing existing history. Apply it with the backend migration workflow against the intended database branch before deploying code that reads the new columns. Do not point the migration command at production unless that is the intended rollout target.
