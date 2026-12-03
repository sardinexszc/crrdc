import { getPublicServices } from "@/utils/supabase/public-content";
import ServicesView, { type Service } from "./services-view";

// Server-rendered so the service cards are in the first response; regenerated
// at most once a minute.
export const revalidate = 60;

export default async function ServicesPage() {
  const { data, error } = await getPublicServices<Service>();
  return <ServicesView initialServices={data} initialError={error} />;
}
