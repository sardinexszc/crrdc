type MagicLinkEmailInput = {
  toEmail: string;
  magicLink: string;
};

type MagicLinkEmailResult = {
  sent: boolean;
  reason?: string;
};

export async function sendMagicLinkEmail(input: MagicLinkEmailInput): Promise<MagicLinkEmailResult> {
  const serviceId = process.env.EMAILJS_SERVICE_ID || process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID;
  const templateId = process.env.EMAILJS_MAGIC_LINK_TEMPLATE_ID || process.env.NEXT_PUBLIC_EMAILJS_MAGIC_LINK_TEMPLATE_ID;
  const publicKey = process.env.EMAILJS_PUBLIC_KEY || process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY;

  if (!serviceId || !templateId || !publicKey) {
    return {
      sent: false,
      reason: "Magic link email is not configured. Set EMAILJS_MAGIC_LINK_TEMPLATE_ID.",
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
      template_params: {
        to_email: input.toEmail,
        to_name: toName,
        magic_link: input.magicLink,
        app_name: "CRRDC Portal",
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
