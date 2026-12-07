import { PushNotifications } from "@capacitor/push-notifications";
import { navigate } from "wouter/use-browser-location";
import { isNativeApp } from "./auth-token";
import { apiRequest } from "./queryClient";

// Push notifications exist only in the iPhone app. The device token is sent to
// the server while someone is logged in, and removed again on logout.
export const pushSupported = isNativeApp;

let deviceToken: string | null = null;
let loggedIn = false;

async function sendToken() {
  if (!deviceToken || !loggedIn) return;
  try {
    await apiRequest("POST", "/api/devices", { token: deviceToken });
  } catch (error) {
    console.error("Could not register for notifications:", error);
  }
}

// Call once at startup, before rendering, so tapping a notification that
// launched the app still opens the right page.
export async function initPush() {
  if (!pushSupported) return;
  await PushNotifications.addListener("registration", (token) => {
    deviceToken = token.value;
    sendToken();
  });
  await PushNotifications.addListener("registrationError", (error) => {
    console.error("Push registration failed:", error);
  });
  await PushNotifications.addListener("pushNotificationActionPerformed", (action) => {
    const path = action.notification.data?.path;
    if (typeof path === "string" && path.startsWith("/")) navigate(path);
  });
}

// Asks for permission (showing the system prompt the first time) and
// registers the device. Returns whether notifications are allowed.
export async function enablePush(): Promise<boolean> {
  if (!pushSupported) return false;
  let status = await PushNotifications.checkPermissions();
  if (status.receive === "prompt" || status.receive === "prompt-with-rationale") {
    status = await PushNotifications.requestPermissions();
  }
  if (status.receive !== "granted") return false;
  await PushNotifications.register();
  return true;
}

export async function pushAllowed(): Promise<boolean> {
  if (!pushSupported) return false;
  return (await PushNotifications.checkPermissions()).receive === "granted";
}

// Called when someone logs in (or the app starts logged in): registers the
// device for them if they've already allowed notifications, without asking.
export async function onLogin() {
  if (!pushSupported) return;
  loggedIn = true;
  if (deviceToken) {
    await sendToken();
  } else if (await pushAllowed()) {
    await PushNotifications.register();
  }
}

// Called just before logging out, while still authenticated, so this device
// stops receiving the user's notifications.
export async function onLogout() {
  if (!pushSupported) return;
  loggedIn = false;
  if (!deviceToken) return;
  try {
    await apiRequest("DELETE", "/api/devices", { token: deviceToken });
  } catch (error) {
    console.error("Could not unregister device:", error);
  }
}
