import type { KeyObject } from "crypto";
import type { Express } from "express";
import { loadAppleKey, signES256Jwt } from "./jwt";

// Apple Maps (MapKit JS) needs a short-lived token signed with a MapKit key
// from your Apple Developer account. Set:
//   MAPKIT_TEAM_ID      your 10-character Team ID
//   MAPKIT_KEY_ID       the Key ID of a key with MapKit JS enabled
//   MAPKIT_PRIVATE_KEY  the contents of that key's .p8 file (newlines may be
//                       written as \n)
// Without them the map shows "Map unavailable" and the rest of the app works.
const TOKEN_LIFETIME_SECONDS = 30 * 60;

function loadKey(): { teamId: string; keyId: string; key: KeyObject } | null {
  const teamId = process.env.MAPKIT_TEAM_ID;
  const keyId = process.env.MAPKIT_KEY_ID;
  const key = loadAppleKey(process.env.MAPKIT_PRIVATE_KEY, "MAPKIT_PRIVATE_KEY");
  if (!teamId || !keyId || !key) return null;
  return { teamId, keyId, key };
}

export function createMapKitToken(
  config: { teamId: string; keyId: string; key: KeyObject },
  now = Math.floor(Date.now() / 1000),
): string {
  return signES256Jwt(config.key, config.keyId, {
    iss: config.teamId,
    iat: now,
    exp: now + TOKEN_LIFETIME_SECONDS,
  });
}

export function setupMapKit(app: Express) {
  const config = loadKey();
  if (!config) {
    console.warn("MapKit is not configured (MAPKIT_TEAM_ID, MAPKIT_KEY_ID, MAPKIT_PRIVATE_KEY): maps are disabled.");
  }

  // Public, because the map shows for logged-out visitors too. Tokens expire
  // after 30 minutes and only allow showing maps.
  app.get("/api/mapkit-token", (_req, res) => {
    if (!config) {
      return res.status(503).json({ message: "Maps are not configured" });
    }
    res.setHeader("Cache-Control", "no-store");
    res.type("text/plain").send(createMapKitToken(config));
  });
}
