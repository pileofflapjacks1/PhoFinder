import { createPrivateKey, sign, type KeyObject } from "crypto";
import type { Express } from "express";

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
  const pem = process.env.MAPKIT_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (!teamId || !keyId || !pem) return null;
  try {
    return { teamId, keyId, key: createPrivateKey(pem) };
  } catch (error) {
    console.error("MAPKIT_PRIVATE_KEY is not a valid private key:", error);
    return null;
  }
}

const base64url = (data: Buffer | string) => Buffer.from(data).toString("base64url");

export function createMapKitToken(
  config: { teamId: string; keyId: string; key: KeyObject },
  now = Math.floor(Date.now() / 1000),
): string {
  const header = base64url(JSON.stringify({ alg: "ES256", kid: config.keyId, typ: "JWT" }));
  const payload = base64url(
    JSON.stringify({ iss: config.teamId, iat: now, exp: now + TOKEN_LIFETIME_SECONDS }),
  );
  // JWTs use the raw r||s form of the ECDSA signature, not DER.
  const signature = sign("sha256", Buffer.from(`${header}.${payload}`), {
    key: config.key,
    dsaEncoding: "ieee-p1363",
  });
  return `${header}.${payload}.${base64url(signature)}`;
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
