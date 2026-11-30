import { supabaseAdmin } from "@/utils/supabase/admin";

type Rule = { bucket: string; limit: number; windowSeconds: number };

/**
 * Records one attempt for each bucket and reports whether any bucket is over
 * its limit inside its window. Backed by public.auth_rate_limits so limits hold
 * across serverless instances. Fails open (allows the request) if the table is
 * unavailable, so a database hiccup never locks staff out.
 */
export async function hitRateLimit(rules: Rule[]): Promise<{ limited: boolean }> {
  try {
    const now = Date.now();
    await supabaseAdmin.from("auth_rate_limits").insert(rules.map((rule) => ({ bucket: rule.bucket })));

    for (const rule of rules) {
      const since = new Date(now - rule.windowSeconds * 1000).toISOString();
      const { count, error } = await supabaseAdmin
        .from("auth_rate_limits")
        .select("id", { count: "exact", head: true })
        .eq("bucket", rule.bucket)
        .gte("created_at", since);
      if (error) throw error;
      if ((count ?? 0) > rule.limit) return { limited: true };
    }

    // Occasionally prune entries older than a day.
    if (Math.random() < 0.05) {
      const cutoff = new Date(now - 24 * 60 * 60 * 1000).toISOString();
      await supabaseAdmin.from("auth_rate_limits").delete().lt("created_at", cutoff);
    }

    return { limited: false };
  } catch (error) {
    console.error("Rate limit check failed; allowing request", error);
    return { limited: false };
  }
}

export function clientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return headers.get("x-real-ip") || "unknown";
}
