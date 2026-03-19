import { supabase } from "@/utils/supabase/client";

export type NotificationType = "project" | "staff" | "document" | "system" | "backup" | "general";

type NotificationPayload = {
  title: string;
  message: string;
  type: NotificationType;
  targetType?: string;
  targetId?: string;
};

export const createNotification = async (payload: NotificationPayload) => {
  try {
    const { data: { user } } = await supabase.auth.getUser();

    await supabase.from("notifications").insert({
      title: payload.title,
      message: payload.message,
      type: payload.type,
      actor_email: user?.email || null,
      target_type: payload.targetType || null,
      target_id: payload.targetId || null,
    });
  } catch (error) {
    console.error("Notification insert failed:", error);
  }
};
