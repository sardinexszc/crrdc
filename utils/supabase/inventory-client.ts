// utils/supabase/inventory-client.ts
// Separate Supabase client for the Inventory database (seeds + food products)
// Requires env vars:
//   NEXT_PUBLIC_INVENTORY_SUPABASE_URL
//   NEXT_PUBLIC_INVENTORY_SUPABASE_ANON_KEY

import { createBrowserClient } from "@supabase/ssr";

const inventoryUrl = process.env.NEXT_PUBLIC_INVENTORY_SUPABASE_URL;
const inventoryAnonKey = process.env.NEXT_PUBLIC_INVENTORY_SUPABASE_ANON_KEY;

export const inventorySupabase = (() => {
  if (!inventoryUrl || !inventoryAnonKey) {
    return new Proxy(
      {},
      {
        get() {
          throw new Error(
            "Inventory Supabase env vars are missing. Set NEXT_PUBLIC_INVENTORY_SUPABASE_URL and NEXT_PUBLIC_INVENTORY_SUPABASE_ANON_KEY."
          );
        },
      }
    ) as ReturnType<typeof createBrowserClient>;
  }

  return createBrowserClient(inventoryUrl, inventoryAnonKey);
})();
