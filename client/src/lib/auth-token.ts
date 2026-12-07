import { Capacitor } from "@capacitor/core";
import { Preferences } from "@capacitor/preferences";

// In the iPhone app, pages are served from the device and the API lives on
// your server, so requests go to VITE_API_URL with a login token. In the
// browser the site and API share an origin and use the session cookie.
export const isNativeApp = Capacitor.isNativePlatform();
export const API_BASE = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");

if (isNativeApp && !API_BASE) {
  console.error("VITE_API_URL is not set, so the app can't reach the server. See README: iPhone app.");
}

const TOKEN_KEY = "authToken";
let token: string | null = null;

// Call once before rendering, so the first requests already carry the token.
export async function loadAuthToken() {
  if (!isNativeApp) return;
  token = (await Preferences.get({ key: TOKEN_KEY })).value;
}

export function getAuthToken() {
  return token;
}

export async function setAuthToken(value: string | null) {
  token = value;
  if (!isNativeApp) return;
  if (value) {
    await Preferences.set({ key: TOKEN_KEY, value });
  } else {
    await Preferences.remove({ key: TOKEN_KEY });
  }
}
