import { supabaseAdmin } from "@/utils/supabase/admin";
import { isClsuEmail, normalizeEmail } from "@/utils/auth/email-domain";

type ProvisionUserInput = {
  userId: string;
  email: string;
  fullName: string;
  clsuEmail?: string | null;
  division?: string | null;
  employeeType?: string | null;
};

export async function provisionPendingUser(input: ProvisionUserInput) {
  const userId = input.userId.trim();
  const email = normalizeEmail(input.email);
  const clsuEmail = normalizeEmail(input.clsuEmail || input.email);

  if (!userId) {
    throw new Error("Missing user id.");
  }

  if (!isClsuEmail(email) || !isClsuEmail(clsuEmail)) {
    throw new Error("Only @clsu.edu.ph accounts can be provisioned.");
  }

  const { data: authUserResult, error: authLookupError } = await supabaseAdmin.auth.admin.getUserById(userId);
  if (authLookupError) {
    throw new Error(authLookupError.message || "Unable to verify auth user.");
  }

  const authUserEmail = normalizeEmail(authUserResult.user?.email || "");
  if (!authUserEmail || authUserEmail !== email) {
    throw new Error("Provisioning email does not match auth account.");
  }

  const { error: userUpsertError } = await supabaseAdmin
    .from("users")
    .upsert(
      {
        id: userId,
        email,
        full_name: input.fullName.trim() || email.split("@")[0],
        role: "pending",
        is_active: false,
      },
      { onConflict: "id" }
    );

  if (userUpsertError) {
    throw new Error(userUpsertError.message || "Unable to provision users record.");
  }

  const { error: profileUpsertError } = await supabaseAdmin
    .from("user_profiles")
    .upsert(
      {
        user_id: userId,
        clsu_email: clsuEmail,
        division: input.division?.trim() || null,
        employee_type: input.employeeType?.trim() || null,
      },
      { onConflict: "user_id" }
    );

  if (profileUpsertError) {
    throw new Error(profileUpsertError.message || "Unable to provision user profile.");
  }
}
