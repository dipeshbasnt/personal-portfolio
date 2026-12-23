'use server';

import { type LoginInput, type AuthResult } from "@/types/auth";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { isAdminUser } from "@/lib/auth/permissions";
import { sendOtpEmail } from "@/lib/email";
import {
  OTP_VERIFIED_COOKIE,
  OTP_VERIFIED_SECONDS,
  checkOtp,
  createOtp,
  createOtpProof,
} from "@/lib/auth/otp";
import { cookies } from "next/headers";

/**
 * Server Action: Sign in with email and password.
 * After successful password validation, generates and sends a 6-digit OTP to the user's email.
 */
export async function signInWithEmail(
  input: LoginInput
): Promise<AuthResult & { otpRequired?: boolean }> {
  const supabase = await createClient();

  const { data, error } = await supabase.auth.signInWithPassword({
    email: input.email,
    password: input.password,
  });

  if (error) {
    return {
      success: false,
      error: "Invalid email or password.",
    };
  }

  if (!data.user) {
    return {
      success: false,
      error: "Unable to sign in. Please try again.",
    };
  }

  // Authorize: only the designated administrator can access the admin panel
  if (!isAdminUser(data.user)) {
    await supabase.auth.signOut();
    return {
      success: false,
      error: "Access denied. Administrator account required.",
    };
  }

  // Every password sign-in needs a fresh code
  (await cookies()).delete(OTP_VERIFIED_COOKIE);

  // Generate and send OTP via email
  try {
    const otp = await createOtp(data.user.id);
    await sendOtpEmail(data.user.email ?? input.email, otp);
  } catch {
    return {
      success: false,
      error: "Failed to send verification email. Please try again.",
    };
  }

  return {
    success: true,
    otpRequired: true,
    user: {
      id: data.user.id,
      email: data.user.email ?? "",
      role: "admin",
      aal: "aal1",
      app_metadata: data.user.app_metadata ?? {},
      user_metadata: data.user.user_metadata ?? {},
    },
  };
}

/**
 * Server Action: Sign out the current user.
 */
export async function signOut(): Promise<{ success: boolean }> {
  const supabase = await createClient();
  const cookieStore = await cookies();
  cookieStore.delete(OTP_VERIFIED_COOKIE);
  await supabase.auth.signOut();
  redirect("/login");
}

/**
 * Server Action: Request a password reset email.
 */
export async function resetPassword(email: string): Promise<AuthResult> {
  const supabase = await createClient();

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/reset-password`,
  });

  if (error) {
    // Don't reveal whether the email exists — return generic success
    return { success: true };
  }

  return { success: true };
}

/**
 * Server Action: Resend OTP email.
 * Only for the signed-in admin, and only to that account's own address.
 */
export async function resendOtp(): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email || !isAdminUser(user)) {
    return { success: false, error: "Please log in again." };
  }

  try {
    const otp = await createOtp(user.id);
    await sendOtpEmail(user.email, otp);
  } catch {
    return { success: false, error: "Failed to resend verification email. Please try again." };
  }

  return { success: true };
}

/**
 * Server Action: Verify OTP code.
 * If valid, sets a signed cookie so the user can access the dashboard.
 */
export async function verifyOtp(code: string): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !isAdminUser(user)) {
    return { success: false, error: "Please log in again." };
  }

  const error = await checkOtp(user, code);
  if (error) {
    return { success: false, error };
  }

  // 7-day cookie so reloads don't break
  (await cookies()).set(OTP_VERIFIED_COOKIE, createOtpProof(user.id), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: OTP_VERIFIED_SECONDS,
    path: "/",
  });

  return { success: true };
}
