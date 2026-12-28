export type LocalAccountId = `U-${string}`;
export type LocalAuthRequest =
  | { mode: "login"; username: string; password: string }
  | {
      mode: "register";
      username: string;
      password: string;
      displayName: string;
    };
export type LocalCredential = {
  id: LocalAccountId;
  username: string;
  salt: string;
  hash: string;
};
const encoder = new TextEncoder();
const usernamePattern = /^[a-z][a-z0-9._-]{2,31}$/;
const idPattern =
  /^U-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const hex = (value: ArrayBuffer | Uint8Array) =>
  [...new Uint8Array(value)]
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("");
const bytes = (value: string) =>
  Uint8Array.from(value.match(/.{2}/g) || [], (x) => parseInt(x, 16));

export function isLocalId(id: unknown): id is LocalAccountId {
  return typeof id === "string" && idPattern.test(id);
}
export function normalizeUsername(value: string) {
  return value.trim().normalize("NFKC").toLowerCase();
}
export function validateAuth(input: LocalAuthRequest): LocalAuthRequest {
  const username = normalizeUsername(input.username);
  if (!usernamePattern.test(username))
    throw Error(
      "نام کاربری باید با حرف انگلیسی شروع شود و ۳ تا ۳۲ حرف، عدد، نقطه یا خط تیره داشته باشد.",
    );
  if (input.password.length < 8 || input.password.length > 128)
    throw Error("رمز عبور باید بین ۸ تا ۱۲۸ نویسه باشد.");
  if (input.mode === "register") {
    const displayName = input.displayName.trim().normalize("NFC");
    if (displayName.length < 2 || displayName.length > 60)
      throw Error("نام نمایشی باید بین ۲ تا ۶۰ نویسه باشد.");
    return { ...input, username, displayName };
  }
  return { ...input, username };
}
function cryptoAvailable() {
  if (!globalThis.crypto?.subtle)
    throw Error(
      "ثبت حساب محلی در این مرورگر در دسترس نیست. از نشانی امن یا localhost استفاده کنید.",
    );
  return globalThis.crypto;
}
async function derive(password: string, salt: string) {
  const c = cryptoAvailable();
  const key = await c.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  return hex(
    await c.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt: bytes(salt),
        iterations: 210000,
        hash: "SHA-256",
      },
      key,
      256,
    ),
  );
}
export function validCredential(x: unknown): x is LocalCredential {
  if (!x || typeof x !== "object") return false;
  const c = x as LocalCredential;
  return (
    isLocalId(c.id) &&
    typeof c.username === "string" &&
    usernamePattern.test(c.username) &&
    typeof c.salt === "string" &&
    /^[a-f0-9]{32}$/.test(c.salt) &&
    typeof c.hash === "string" &&
    /^[a-f0-9]{64}$/.test(c.hash) &&
    Object.keys(c).length === 4
  );
}
export async function prepareRegistration(
  input: Extract<LocalAuthRequest, { mode: "register" }>,
) {
  const clean = validateAuth(input);
  if (clean.mode !== "register") throw Error("نوع درخواست معتبر نیست.");
  const c = cryptoAvailable();
  const salt = hex(c.getRandomValues(new Uint8Array(16)));
  const id: LocalAccountId = `U-${c.randomUUID()}`;
  const credential: LocalCredential = {
    id,
    username: clean.username,
    salt,
    hash: await derive(clean.password, salt),
  };
  return {
    credential,
    account: { id, displayName: clean.displayName, version: 1 },
  };
}
export async function verifyCredential(
  credential: LocalCredential,
  password: string,
) {
  if (
    !validCredential(credential) ||
    password.length < 8 ||
    password.length > 128
  )
    return false;
  const candidate = await derive(password, credential.salt);
  let diff = 0;
  for (let i = 0; i < credential.hash.length; i++)
    diff |= candidate.charCodeAt(i) ^ credential.hash.charCodeAt(i);
  return diff === 0;
}
