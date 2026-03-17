type ApprovalEmailInput = {
  toEmail: string;
  fullName: string;
  loginUrl: string;
  assignedRole: "administrative" | "information_communication" | "super_admin";
};

type ApprovalEmailResult = {
  sent: boolean;
  reason?: string;
};

export async function sendApprovalEmail(input: ApprovalEmailInput): Promise<ApprovalEmailResult> {
  const serviceId = process.env.EMAILJS_SERVICE_ID || process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID;
  const templateId = process.env.EMAILJS_APPROVAL_TEMPLATE_ID || process.env.NEXT_PUBLIC_EMAILJS_APPROVAL_TEMPLATE_ID;
  const publicKey = process.env.EMAILJS_PUBLIC_KEY || process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY;

  if (!serviceId || !templateId || !publicKey) {
    return {
      sent: false,
      reason: "Approval email is not configured. Set EMAILJS_SERVICE_ID, EMAILJS_APPROVAL_TEMPLATE_ID, and EMAILJS_PUBLIC_KEY.",
    };
  }

  const roleLabelMap: Record<ApprovalEmailInput["assignedRole"], string> = {
    administrative: "Administrative",
    information_communication: "Information and Communication",
    super_admin: "Super Admin",
  };

  const assignedRoleLabel = roleLabelMap[input.assignedRole];
  const emailSubject = "Your CRRDC Portal access has been approved";
  const emailHeadline = "Access Approved";
  const emailMessage = `Hello ${input.fullName}, your account request has been approved by the Super Admin.`;
  const nextStepMessage = "You can now sign in using your CLSU Google account and access the CRRDC web app dashboard.";

  const response = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      service_id: serviceId,
      template_id: templateId,
      user_id: publicKey,
      template_params: {
        to_email: input.toEmail,
        to_name: input.fullName,
        subject: emailSubject,
        headline: emailHeadline,
        message: emailMessage,
        next_steps: nextStepMessage,
        login_url: input.loginUrl,
        app_name: "CRRDC Portal",
        assigned_role: assignedRoleLabel,
        support_note: "If you cannot sign in, contact the CRRDC admin team.",
      },
    }),
  });

  if (!response.ok) {
    const responseText = await response.text();
    return {
      sent: false,
      reason: responseText || "EmailJS rejected the approval email request.",
    };
  }

  return { sent: true };
}
