const encoder = new TextEncoder();

/** Constant-time string comparison. Both values are hashed first so length differences do not leak. */
export async function safeEqual(a: string, b: string): Promise<boolean> {
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(a)),
    crypto.subtle.digest("SHA-256", encoder.encode(b)),
  ]);
  return crypto.subtle.timingSafeEqual(hashA, hashB);
}

/**
 * Twilio request signature: Base64(HMAC-SHA1(authToken, fullUrl + each POST key+value, keys sorted)).
 * Array sort is stable, so repeated keys keep their original order.
 */
export async function computeTwilioSignature(
  authToken: string,
  url: string,
  params: ReadonlyArray<readonly [string, string]>,
): Promise<string> {
  const sorted = [...params].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const data = url + sorted.map(([key, value]) => key + value).join("");
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(authToken),
    { name: "HMAC", hash: "SHA-1" },
    false,
    ["sign"],
  );
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(data)));
  let binary = "";
  for (const byte of signature) binary += String.fromCharCode(byte);
  return btoa(binary);
}

export async function isValidTwilioRequest(
  authToken: string,
  url: string,
  params: ReadonlyArray<readonly [string, string]>,
  signature: string | null,
): Promise<boolean> {
  if (!authToken || !signature) return false;
  const expected = await computeTwilioSignature(authToken, url, params);
  return safeEqual(expected, signature);
}

/** Checks an `Authorization: Bearer <secret>` header. An unset secret always fails. */
export async function hasBearer(request: Request, secret: string): Promise<boolean> {
  const header = request.headers.get("Authorization") ?? "";
  if (!secret || !header.startsWith("Bearer ")) return false;
  return safeEqual(header.slice("Bearer ".length), secret);
}
