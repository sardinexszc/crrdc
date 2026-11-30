import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { requireModuleAccess } from "@/utils/auth/api-guard";
import { getExpectedDriveOwnerEmail } from "@/utils/google/drive";
import {
  DRIVE_OAUTH_CALLBACK_PATH,
  DRIVE_OAUTH_SCOPES,
  DRIVE_OAUTH_STATE_COOKIE,
  createDriveOAuthClient,
  sanitizeDriveReturnPath,
} from "@/utils/google/drive-oauth";

export const runtime = "nodejs";

// GET /api/drive/connect?returnTo=/faculties-staff
// Starts Google consent for the shared Drive account. Does not change the app login session.
export async function GET(request: NextRequest) {
  const guard = await requireModuleAccess("/faculties-staff");
  if (!guard.ok) return guard.response;

  const returnTo = sanitizeDriveReturnPath(request.nextUrl.searchParams.get("returnTo"));

  let oauth;
  try {
    oauth = createDriveOAuthClient(request);
  } catch (error) {
    console.error("drive connect misconfigured", error);
    return NextResponse.redirect(new URL(`${returnTo}?drive_error=config`, request.url));
  }

  const state = randomBytes(24).toString("base64url");
  const ownerEmail = await getExpectedDriveOwnerEmail();

  const authUrl = oauth.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: true,
    scope: DRIVE_OAUTH_SCOPES,
    state,
    hd: "clsu.edu.ph",
    ...(ownerEmail ? { login_hint: ownerEmail } : {}),
  });

  const response = NextResponse.redirect(authUrl);
  response.cookies.set(DRIVE_OAUTH_STATE_COOKIE, JSON.stringify({ state, returnTo }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: DRIVE_OAUTH_CALLBACK_PATH,
    maxAge: 600,
  });
  return response;
}
