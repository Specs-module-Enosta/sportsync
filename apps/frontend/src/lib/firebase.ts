import { getAnalytics, isSupported } from "firebase/analytics";
import { getApp, getApps, initializeApp } from "firebase/app";
import { getMessaging, getToken, isSupported as isMessagingSupported, onMessage, deleteToken } from "firebase/messaging";
import { registerFcmToken, unregisterFcmToken } from "./notifications-api";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

export const firebaseApp = firebaseConfig.projectId
  ? (getApps().length ? getApp() : initializeApp(firebaseConfig))
  : null;
const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY;

async function waitForActiveWorker(
  registration: ServiceWorkerRegistration,
): Promise<ServiceWorkerRegistration> {
  if (registration.active?.state === "activated") return registration;
  const worker = registration.installing ?? registration.waiting ?? registration.active;
  if (!worker) return navigator.serviceWorker.ready;
  await new Promise<void>((resolve, reject) => {
    const onStateChange = () => {
      if (worker.state === "activated") {
        worker.removeEventListener("statechange", onStateChange);
        resolve();
      } else if (worker.state === "redundant") {
        worker.removeEventListener("statechange", onStateChange);
        reject(new Error("Service Worker không thể kích hoạt. Hãy tải lại trang và thử lại."));
      }
    };
    if (worker.state === "activated") {
      resolve();
      return;
    }
    worker.addEventListener("statechange", onStateChange);
  });
  return registration;
}

async function registerMessagingWorker() {
  const scriptUrl = new URL("/firebase-messaging-sw.js", window.location.origin);
  scriptUrl.searchParams.set("config", JSON.stringify(firebaseConfig));
  const registration = await navigator.serviceWorker.register(scriptUrl.toString(), { scope: "/" });
  return waitForActiveWorker(registration);
}

export const analytics = firebaseApp
  ? isSupported().then((supported) => supported ? getAnalytics(firebaseApp) : null)
  : Promise.resolve(null);

export type PushRegistrationState = "unsupported" | "missing-config" | "denied" | "registered";

export type PushReadiness = "unsupported" | "missing-config" | "ready";

export async function getPushReadiness(): Promise<PushReadiness> {
  if (typeof window === "undefined" || !("Notification" in window) || !("serviceWorker" in navigator)) {
    return "unsupported";
  }
  if (!(await isMessagingSupported())) return "unsupported";
  const requiredConfig = [firebaseConfig.apiKey, firebaseConfig.projectId,
    firebaseConfig.messagingSenderId, firebaseConfig.appId, vapidKey];
  if (!firebaseApp || requiredConfig.some((value) => !value?.trim())) return "missing-config";
  return "ready";
}

export async function browserPushSupported() {
  return (await getPushReadiness()) === "ready";
}

export async function enableBrowserPush(): Promise<PushRegistrationState> {
  const readiness = await getPushReadiness();
  if (readiness !== "ready") return readiness;
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return "denied";
  if (!(await isMessagingSupported())) return "unsupported";

  const serviceWorkerRegistration = await registerMessagingWorker();
  const messaging = getMessaging(firebaseApp!);
  const token = await getToken(messaging, { vapidKey, serviceWorkerRegistration });
  if (!token) throw new Error("Firebase did not return a browser registration token.");
  await registerFcmToken(token, navigator.userAgent.slice(0, 120));
  return "registered";
}

export async function syncGrantedBrowserPush(): Promise<boolean> {
  if (Notification.permission !== "granted" || !(await browserPushSupported())) return false;
  const registration = await registerMessagingWorker();
  const token = await getToken(getMessaging(firebaseApp!), { vapidKey, serviceWorkerRegistration: registration });
  if (!token) return false;
  await registerFcmToken(token, navigator.userAgent.slice(0, 120));
  return true;
}

export async function listenForForegroundMessages(callback: (message: {
  title: string; body: string; url: string; notificationId?: string;
}) => void): Promise<() => void> {
  if (!firebaseApp || !(await isMessagingSupported())) return () => undefined;
  return onMessage(getMessaging(firebaseApp), (payload) => {
    const data = payload.data ?? {};
    callback({
      title: payload.notification?.title ?? "Sport Sync",
      body: payload.notification?.body ?? "Bạn có thông báo mới.",
      url: data.url ?? "/nguoi-choi/trung-tam-thong-bao",
      notificationId: data.notificationId,
    });
  });
}

export async function removeBrowserPushToken(): Promise<void> {
  if (!vapidKey || !firebaseApp || !(await isMessagingSupported())) return;
  const registration = await navigator.serviceWorker.getRegistration("/");
  if (!registration) return;
  const messaging = getMessaging(firebaseApp);
  const token = await getToken(messaging, { vapidKey, serviceWorkerRegistration: registration });
  if (token) await unregisterFcmToken(token);
  await deleteToken(messaging);
}
