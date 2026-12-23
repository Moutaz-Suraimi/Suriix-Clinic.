import { randomBytes, scryptSync, timingSafeEqual } from "crypto";

const KEY_LENGTH = 64;
const SALT_BYTES = 16;

/**
 * Hashes a password with a per-user random salt using Node's built-in scrypt KDF.
 * Format: `scrypt:<hex-salt>:<hex-derived-key>`
 */
export function hashPassword(plainPassword: string): string {
  const salt = randomBytes(SALT_BYTES).toString("hex");
  const derivedKey = scryptSync(plainPassword, salt, KEY_LENGTH).toString("hex");
  return `scrypt:${salt}:${derivedKey}`;
}

/**
 * Constant-time password verification against a stored scrypt hash.
 */
export function verifyPassword(plainPassword: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") {
    return false;
  }

  const [, salt, originalHex] = parts;
  if (!salt || !originalHex) {
    return false;
  }

  const derivedBuffer = scryptSync(plainPassword, salt, KEY_LENGTH);
  const originalBuffer = Buffer.from(originalHex, "hex");

  if (derivedBuffer.length !== originalBuffer.length) {
    return false;
  }

  return timingSafeEqual(derivedBuffer, originalBuffer);
}
