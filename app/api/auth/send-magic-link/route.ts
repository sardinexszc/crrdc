import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/utils/supabase/admin";
import { isClsuEmail, normalizeEmail } from "@/utils/auth/email-domain";
import { sendMagicLinkEmail } from "@/utils/email/magic-link-email";

function resolveCanonicalAppUrl(request: NextRequest) {
  const configuredAppUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configuredAppUrl && /^https?:\/\//.test(configuredAppUrl)) {
    return configuredAppUrl.replace(/\/$/, "");
  }

  // In Vercel previews, this ensures auth links still return to the production domain.
  const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (productionHost) {
    return `https://${productionHost.replace(/^https?:\/\//, "").replace(/\/$/, "")}`;
  }

  return request.nextUrl.origin;
}

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();

    if (!email || typeof email !== "string") {
      return NextResponse.json({ error: "Email is required." }, { status: 400 });
    }

    const normalizedEmail = normalizeEmail(email);

    // Validate CLSU email
    if (!isClsuEmail(normalizedEmail)) {
      return NextResponse.json(
        { error: "Only @clsu.edu.ph email addresses are allowed." },
        { status: 400 }
      );
    }

    // Check if user exists in auth
    const { data: authUsers, error: authLookupError } = await supabaseAdmin.auth.admin.listUsers();

    if (authLookupError) {
      console.error("Auth lookup error:", authLookupError);
      return NextResponse.json(
        { error: "Unable to verify email." },
        { status: 500 }
      );
    }

    const existingAuthUser = authUsers?.users.find(
      (u) => normalizeEmail(u.email || "") === normalizedEmail
    );

    // If user doesn't exist in auth, create them
    if (!existingAuthUser) {
      const { data: newAuthUser, error: createAuthError } = await supabaseAdmin.auth.admin.createUser({
        email: normalizedEmail,
        password: Math.random().toString(36).slice(-12), // Random password, won't be used
        email_confirm: false, // Require email confirmation via magic link
      });

      if (createAuthError) {
        console.error("Auth creation error:", createAuthError);
        return NextResponse.json(
          { error: "Unable to register email address." },
          { status: 500 }
        );
      }

      // Provision as pending user
      if (newAuthUser?.user) {
        const { error: provisionError } = await supabaseAdmin
          .from("users")
          .upsert(
            {
              id: newAuthUser.user.id,
              email: normalizedEmail,
              full_name: normalizedEmail.split("@")[0],
              role: "pending",
              is_active: false,
            },
            { onConflict: "id" }
          );

        if (provisionError) {
          console.error("Provision error:", provisionError);
          return NextResponse.json(
            { error: "User registered but provisioning failed." },
            { status: 500 }
          );
        }
      }
    }

    // Generate magic link without Supabase sending the email
    const appUrl = resolveCanonicalAppUrl(request);

    const { data: linkData, error: magicLinkError } = await supabaseAdmin.auth.admin.generateLink({
      type: "magiclink",
      email: normalizedEmail,
      options: {
        redirectTo: `${appUrl}/auth/callback`,
      },
    });

    if (magicLinkError || !linkData?.properties?.hashed_token) {
      console.error("Magic link generation error:", magicLinkError);
      return NextResponse.json(
        { error: "Unable to generate sign-in link. Please try again later." },
        { status: 500 }
      );
    }

    // Build a direct link to our callback bypassing Supabase's verify page
    const directLink = `${appUrl}/auth/callback?token_hash=${linkData.properties.hashed_token}&type=email`;

    // Send the link via EmailJS
    const { sent, reason } = await sendMagicLinkEmail({
      toEmail: normalizedEmail,
      magicLink: directLink,
    });

    if (!sent) {
      console.error("Magic link email send error:", reason);
      return NextResponse.json(
        { error: "Unable to send sign-in link. Please try again later." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      message: "Sign-in link sent to your email.",
    });
  } catch (error: any) {
    console.error("Send magic link error:", error);
    return NextResponse.json(
      { error: error?.message || "An error occurred while sending the sign-in link." },
      { status: 500 }
    );
  }
}
