import http2 from "http2";
import type { KeyObject } from "crypto";
import { storage } from "./storage";
import { loadAppleKey, signES256Jwt } from "./jwt";

// Sends iPhone push notifications through Apple Push Notification service
// (APNs). Set:
//   APNS_KEY_ID        Key ID of a key with Apple Push Notifications enabled
//   APNS_PRIVATE_KEY   the contents of that key's .p8 file
//   APNS_TEAM_ID       your Team ID (defaults to MAPKIT_TEAM_ID)
//   APNS_BUNDLE_ID     the app's bundle ID (appId in capacitor.config.ts)
//   APNS_PRODUCTION    "true" for TestFlight and App Store builds; leave unset
//                      for builds you run from Xcode, which use the sandbox
// Without them nothing is sent and the rest of the app works.

type ApnsConfig = { teamId: string; keyId: string; key: KeyObject; topic: string; host: string };

function loadConfig(): ApnsConfig | null {
  const keyId = process.env.APNS_KEY_ID;
  const teamId = process.env.APNS_TEAM_ID || process.env.MAPKIT_TEAM_ID;
  const topic = process.env.APNS_BUNDLE_ID;
  const key = loadAppleKey(process.env.APNS_PRIVATE_KEY, "APNS_PRIVATE_KEY");
  if (!keyId || !teamId || !topic || !key) return null;
  const host =
    process.env.APNS_HOST || // only for testing against a local server
    (process.env.APNS_PRODUCTION === "true"
      ? "https://api.push.apple.com"
      : "https://api.sandbox.push.apple.com");
  return { teamId, keyId, key, topic, host };
}

const config = loadConfig();
if (!config) {
  console.warn("Push notifications are not configured (APNS_KEY_ID, APNS_PRIVATE_KEY, APNS_BUNDLE_ID): none will be sent.");
}

// APNs wants the same token reused, refreshed between 20 and 60 minutes.
let cachedJwt: { value: string; issuedAt: number } | null = null;
function providerToken(cfg: ApnsConfig) {
  const now = Math.floor(Date.now() / 1000);
  if (!cachedJwt || now - cachedJwt.issuedAt > 40 * 60) {
    cachedJwt = { value: signES256Jwt(cfg.key, cfg.keyId, { iss: cfg.teamId, iat: now }), issuedAt: now };
  }
  return cachedJwt.value;
}

export type PushMessage = {
  title: string;
  body: string;
  // App path to open when the notification is tapped
  path?: string;
};

function sendOne(
  session: http2.ClientHttp2Session,
  cfg: ApnsConfig,
  token: string,
  payload: string,
): Promise<{ status: number; reason?: string }> {
  return new Promise((resolve, reject) => {
    const req = session.request({
      ":method": "POST",
      ":path": `/3/device/${token}`,
      authorization: `bearer ${providerToken(cfg)}`,
      "apns-topic": cfg.topic,
      "apns-push-type": "alert",
      "apns-priority": "10",
      "content-type": "application/json",
    });
    let status = 0;
    let body = "";
    req.on("response", (headers) => {
      status = Number(headers[":status"]);
    });
    req.setEncoding("utf8");
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      let reason: string | undefined;
      try {
        reason = body ? JSON.parse(body).reason : undefined;
      } catch {
        reason = body;
      }
      resolve({ status, reason });
    });
    req.on("error", reject);
    req.end(payload);
  });
}

// Sends a notification to every device of the given users. Never throws:
// notifications are a nice extra, and failures are only logged.
export async function notifyUsers(userIds: number[], message: PushMessage): Promise<void> {
  if (!config || userIds.length === 0) return;
  try {
    const tokens = await storage.getDeviceTokens(userIds);
    if (tokens.length === 0) return;

    const payload = JSON.stringify({
      aps: { alert: { title: message.title, body: message.body }, sound: "default" },
      path: message.path,
    });

    const session = http2.connect(config.host);
    session.on("error", (error) => console.error("APNs connection error:", error));
    try {
      const results = await Promise.allSettled(
        tokens.map((token) => sendOne(session, config, token, payload)),
      );
      for (let i = 0; i < results.length; i++) {
        const result = results[i];
        if (result.status === "rejected") {
          console.error("APNs request failed:", result.reason);
          continue;
        }
        const { status, reason } = result.value;
        if (status === 200) continue;
        if (status === 410 || reason === "Unregistered") {
          // The app was deleted or notifications were turned off for good.
          await storage.deleteDeviceToken(tokens[i]);
        } else if (reason === "BadDeviceToken") {
          console.error(
            "APNs rejected a device token (BadDeviceToken). This usually means APNS_PRODUCTION doesn't match " +
              "the build: unset for Xcode builds, \"true\" for TestFlight and App Store builds.",
          );
        } else {
          console.error(`APNs error ${status}: ${reason ?? "unknown"}`);
        }
      }
    } finally {
      session.close();
    }
  } catch (error) {
    console.error("Error sending notifications:", error);
  }
}
