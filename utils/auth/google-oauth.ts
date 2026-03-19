export const getGoogleOAuthErrorMessage = (message?: string | null) => {
  const normalized = String(message || "").toLowerCase();

  if (
    normalized.includes("unsupported provider") ||
    normalized.includes("provider is not enabled")
  ) {
    return "Google sign-in is not enabled in Supabase. Enable the Google provider in Supabase Authentication > Providers and configure its OAuth client credentials.";
  }

  if (normalized.includes("redirect") && normalized.includes("url")) {
    return "Google sign-in redirect URL is not configured correctly. Check the authorized redirect URLs in Supabase and Google Cloud Console.";
  }

  return message || "Unable to start Google sign-in.";
};
