import { google } from "googleapis";
import type { NextRequest } from "next/server";

// Dedicated OAuth flow for the shared Google Drive connection. It uses the same
// OAuth client (GOOGLE_CLIENT_ID/SECRET) that utils/google/drive.ts uses to refresh
// the token, so the saved refresh token always matches the client that uses it.
// The callback path is the one the old NextAuth Google provider used, which is
// already registered as an authorized redirect URI in Google Cloud.

export const DRIVE_OAUTH_CALLBACK_PATH = "/api/auth/callback/google";
export const DRIVE_OAUTH_STATE_COOKIE = "drive_oauth_state";
export const DRIVE_OAUTH_SCOPES = [
  "openid",
  "email",
  "profile",
  "https://www.googleapis.com/auth/drive",
];

const ALLOWED_RETURN_PATHS = new Set(["/faculties-staff", "/document-management"]);

export const sanitizeDriveReturnPath = (value: string | null | undefined) =>
  value && ALLOWED_RETURN_PATHS.has(value) ? value : "/faculties-staff";

export const getAppBaseUrl = (request: NextRequest) => {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured && /^https?:\/\//.test(configured)) {
    return configured.replace(/\/$/, "");
  }
  return request.nextUrl.origin;
};

export const createDriveOAuthClient = (request: NextRequest) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error("GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET must be set.");
  }
  return new google.auth.OAuth2(clientId, clientSecret, `${getAppBaseUrl(request)}${DRIVE_OAUTH_CALLBACK_PATH}`);
};
