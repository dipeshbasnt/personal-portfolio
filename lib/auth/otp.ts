import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import type { User } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const OTP_VERIFIED_COOKIE = "portfolio_otp_verified";
export const OTP_VERIFIED_SECONDS = 7 * 24 * 60 * 60;
const OTP_EXPIRY_MS = 5 * 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;

type PendingOtp = { hash: string; expiresAt: number; attempts: number };

const sign = (value: string) =>
  createHmac("sha256", process.env.SUPABASE_SECRET_KEY!).update(value).digest("hex");

const matches = (actual: string, expected: string) => {
  const a = Buffer.from(actual);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
};

const hashCode = (userId: string, code: string, expiresAt: number) =>
  sign(`otp:${userId}:${code}:${expiresAt}`);

// Kept in app_metadata because only the server's secret key can change it.
// The code itself is never stored, only a keyed hash.
const savePendingOtp = async (userId: string, otp: PendingOtp | null) => {
  const { error } = await supabaseAdmin.auth.admin.updateUserById(userId, {
    app_metadata: { otp },
  });
  if (error) throw new Error(`Could not save login code: ${error.message}`);
};

export const createOtp = async (userId: string): Promise<string> => {
  const code = randomInt(100000, 1000000).toString();
  const expiresAt = Date.now() + OTP_EXPIRY_MS;
  await savePendingOtp(userId, { hash: hashCode(userId, code, expiresAt), expiresAt, attempts: 0 });
  return code;
};

/** Returns an error message, or null when the code is right. */
export const checkOtp = async (user: User, code: string): Promise<string | null> => {
  const otp = user.app_metadata.otp as PendingOtp | null | undefined;

  if (!otp) return "No pending code found. Please request a new one.";
  if (Date.now() > otp.expiresAt) return "OTP has expired. Please request a new one.";
  if (otp.attempts >= OTP_MAX_ATTEMPTS) return "Too many attempts. Please request a new code.";

  // shortcut: read-then-write, so guesses sent at the same instant can share one
  // attempt. Move the count to a database function if there is ever more than one admin.
  if (!matches(hashCode(user.id, code, otp.expiresAt), otp.hash)) {
    await savePendingOtp(user.id, { ...otp, attempts: otp.attempts + 1 });
    return "Invalid verification code.";
  }

  await savePendingOtp(user.id, null);
  return null;
};

/** Signed cookie value proving that this user passed the code step. */
export const createOtpProof = (userId: string) => {
  const expiresAt = Date.now() + OTP_VERIFIED_SECONDS * 1000;
  return `${expiresAt}.${sign(`verified:${userId}:${expiresAt}`)}`;
};

export const hasOtpProof = (userId: string, cookieValue: string | undefined) => {
  const [expiresAt = "", signature = ""] = cookieValue?.split(".") ?? [];
  return Number(expiresAt) > Date.now() && matches(signature, sign(`verified:${userId}:${expiresAt}`));
};
