type MagicLinkEmailInput = {
  toEmail: string;
  magicLink: string;
};

type MagicLinkEmailResult = {
  sent: boolean;
  reason?: string;
};

export async function sendMagicLinkEmail(input: MagicLinkEmailInput): Promise<MagicLinkEmailResult> {
  // This helper uses the EmailJS private key, so it must never run in the browser.
  if (typeof window !== "undefined") {
    throw new Error("sendMagicLinkEmail must only be called on the server.");
  }

  const serviceId = process.env.EMAILJS_SERVICE_ID || process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID;
  const templateId =
    process.env.EMAILJS_MAGIC_LINK_TEMPLATE_ID ||
    process.env.NEXT_PUBLIC_EMAILJS_MAGIC_LINK_TEMPLATE_ID ||
    process.env.EMAILJS_APPROVAL_TEMPLATE_ID ||
    process.env.NEXT_PUBLIC_EMAILJS_APPROVAL_TEMPLATE_ID;
  const publicKey = process.env.EMAILJS_PUBLIC_KEY || process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY;
  // Server-only secret: never read it from a NEXT_PUBLIC_ variable, which Next.js inlines into client bundles.
  const privateKey = process.env.EMAILJS_PRIVATE_KEY;

  if (!serviceId || !templateId || !publicKey) {
    return {
      sent: false,
      reason: "Magic link email is not configured. Set EMAILJS_SERVICE_ID, EMAILJS_MAGIC_LINK_TEMPLATE_ID (or EMAILJS_APPROVAL_TEMPLATE_ID), and EMAILJS_PUBLIC_KEY.",
    };
  }

  const toName = input.toEmail.split("@")[0];

  const response = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      service_id: serviceId,
      template_id: templateId,
      user_id: publicKey,
      accessToken: privateKey,
      template_params: {
        to_email: input.toEmail,
        to_name: toName,
        subject: "Your CRRDC Portal sign-in link",
        headline: "Sign in to CRRDC Portal",
        message: `Hello ${toName}, click the link below to sign in to the CRRDC Portal.`,
        next_steps: "This link expires in 1 hour and can only be used once.",
        login_url: input.magicLink,
        app_name: "CRRDC Portal",
        assigned_role: "",
        support_note: "If you did not request this, you can ignore this email.",
      },
    }),
  });

  if (!response.ok) {
    const responseText = await response.text();
    return {
      sent: false,
      reason: responseText || "EmailJS rejected the magic link email request.",
    };
  }

  return { sent: true };
}
