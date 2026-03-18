//utils/supabase/client.ts

import { createBrowserClient } from "@supabase/ssr";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const supabase = (() => {
  if (!supabaseUrl || !supabaseAnonKey) {
    // Avoid crashing builds when env vars are missing.
    // Accessing this on the client without envs will throw a clear error.
    return new Proxy(
      {},
      {
        get() {
          throw new Error(
            "Supabase env vars are missing. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY."
          );
        },
      }
    ) as ReturnType<typeof createBrowserClient>;
  }

  const browserStorage =
    typeof window !== "undefined"
      ? {
          getItem: (key: string) => window.localStorage.getItem(key),
          setItem: (key: string, value: string) => window.localStorage.setItem(key, value),
          removeItem: (key: string) => window.localStorage.removeItem(key),
        }
      : undefined;

  return createBrowserClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      flowType: "pkce",
      persistSession: true,
      detectSessionInUrl: false,
      storage: browserStorage,
    },
  });
})();
