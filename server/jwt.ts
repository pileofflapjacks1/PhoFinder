import { createPrivateKey, sign, type KeyObject } from "crypto";

// Apple's services (MapKit JS, push notifications) authenticate with JWTs
// signed by a .p8 key from your Apple Developer account.

export function loadAppleKey(pem: string | undefined, name: string): KeyObject | null {
  if (!pem) return null;
  try {
    return createPrivateKey(pem.replace(/\\n/g, "\n"));
  } catch (error) {
    console.error(`${name} is not a valid private key:`, error);
    return null;
  }
}

const base64url = (data: Buffer | string) => Buffer.from(data).toString("base64url");

export function signES256Jwt(
  key: KeyObject,
  keyId: string,
  claims: Record<string, unknown>,
): string {
  const header = base64url(JSON.stringify({ alg: "ES256", kid: keyId, typ: "JWT" }));
  const payload = base64url(JSON.stringify(claims));
  // JWTs use the raw r||s form of the ECDSA signature, not DER.
  const signature = sign("sha256", Buffer.from(`${header}.${payload}`), {
    key,
    dsaEncoding: "ieee-p1363",
  });
  return `${header}.${payload}.${base64url(signature)}`;
}
