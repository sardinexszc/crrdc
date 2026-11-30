import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { requireModuleAccess } from "@/utils/auth/api-guard";
import { isSuperUser } from "@/utils/auth/rbac";
import { getExpectedDriveOwnerEmail, saveDriveToken } from "@/utils/google/drive";
import {
  DRIVE_OAUTH_CALLBACK_PATH,
  DRIVE_OAUTH_STATE_COOKIE,
  createDriveOAuthClient,
  sanitizeDriveReturnPath,
} from "@/utils/google/drive-oauth";

export const runtime = "nodejs";

const safeEqual = (a: string, b: string) => {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
};

// Google redirects here after the Drive consent screen started by /api/drive/connect.
export async function GET(request: NextRequest) {
  let returnTo = "/faculties-staff";
  const finish = (query: string) => {
    const response = NextResponse.redirect(new URL(`${returnTo}?${query}`, request.url));
    response.cookies.set(DRIVE_OAUTH_STATE_COOKIE, "", { path: DRIVE_OAUTH_CALLBACK_PATH, maxAge: 0 });
    return response;
  };

  // 1. The state must match the one we set, so this can't be triggered by another site.
  let saved: { state?: string; returnTo?: string } = {};
  try {
    saved = JSON.parse(request.cookies.get(DRIVE_OAUTH_STATE_COOKIE)?.value || "{}");
  } catch {
    saved = {};
  }
  returnTo = sanitizeDriveReturnPath(saved.returnTo);
  const state = request.nextUrl.searchParams.get("state") || "";
  if (!saved.state || !state || !safeEqual(saved.state, state)) {
    return finish("drive_error=state");
  }

  if (request.nextUrl.searchParams.get("error")) {
    return finish("drive_error=denied");
  }

  // 2. Only an approved, logged-in user of the app may change the Drive connection.
  const guard = await requireModuleAccess("/faculties-staff");
  if (!guard.ok || !guard.user) return guard.response;

  const code = request.nextUrl.searchParams.get("code");
  if (!code) return finish("drive_error=denied");

  try {
    const oauth = createDriveOAuthClient(request);
    const { tokens } = await oauth.getToken(code);
    if (!tokens.id_token) return finish("drive_error=token");

    const ticket = await oauth.verifyIdToken({
      idToken: tokens.id_token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    const googleEmail = String(payload?.email || "").toLowerCase();
    if (!googleEmail || !payload?.email_verified || !googleEmail.endsWith("@clsu.edu.ph")) {
      return finish("drive_error=account");
    }

    // 3. Only the designated Drive owner account can be connected. If no owner is
    //    configured or saved yet, only the super admin may choose it.
    const ownerEmail = await getExpectedDriveOwnerEmail();
    if (ownerEmail ? googleEmail !== ownerEmail : !isSuperUser(guard.user.email, guard.rawRole)) {
      return finish("drive_error=account");
    }

    if (!tokens.refresh_token) return finish("drive_error=token");

    await saveDriveToken({
      email: googleEmail,
      refresh_token: tokens.refresh_token,
      access_token: tokens.access_token || undefined,
      expires_at: tokens.expiry_date || undefined,
    });

    return finish("drive=connected");
  } catch (error) {
    console.error("drive oauth callback failed", error);
    return finish("drive_error=token");
  }
}
