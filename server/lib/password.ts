import { randomBytes, scrypt as nodeScrypt, timingSafeEqual } from "node:crypto";

import { HttpError } from "./http";

// A valid scrypt hash used to equalize timing when the account does not exist.
export const DUMMY_PASSWORD_HASH =
  "scrypt$16384$8$1$0539iguf7uxGpLkg0DBrgw$heUvPmDjGnyn6kAizoIBPuSoYMl7C7RkDPnYqawmfSft_8mI554TyuTsPdkgN3TrGg9fCi0AmU9HTuN33LsOxw";

const KEYLEN = 64;
const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const MAXMEM = 64 * 1024 * 1024;

function derive(password: string, salt: Buffer, keylen: number, n: number, r: number, p: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    nodeScrypt(password, salt, keylen, { N: n, r, p, maxmem: MAXMEM }, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await derive(password, salt, KEYLEN, SCRYPT_N, SCRYPT_R, SCRYPT_P);
  return [
    "scrypt",
    SCRYPT_N,
    SCRYPT_R,
    SCRYPT_P,
    salt.toString("base64url"),
    key.toString("base64url"),
  ].join("$");
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;

  const n = Number(parts[1]);
  const r = Number(parts[2]);
  const p = Number(parts[3]);
  if (!Number.isInteger(n) || !Number.isInteger(r) || !Number.isInteger(p)) return false;
  if (n < 2 || n > 1 << 20 || r < 1 || r > 32 || p < 1 || p > 16) return false;

  let salt: Buffer;
  let expected: Buffer;
  try {
    salt = Buffer.from(parts[4], "base64url");
    expected = Buffer.from(parts[5], "base64url");
  } catch {
    return false;
  }
  if (salt.length === 0 || expected.length === 0) return false;

  const actual = await derive(password, salt, expected.length, n, r, p);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function validatePassword(value: unknown): string {
  if (typeof value !== "string") {
    throw new HttpError(422, "password is required");
  }
  if (value.length < 8) {
    throw new HttpError(422, "password must be at least 8 characters");
  }
  if (value.length > 128) {
    throw new HttpError(422, "password must be at most 128 characters");
  }
  return value;
}
