import { getPublicExtensionActivities } from "@/utils/supabase/public-content";
import ExtensionActivitiesView, { type ExtensionActivity } from "./extension-view";

// Server-rendered so the activity cards are in the first response;
// regenerated at most once a minute.
export const revalidate = 60;

export default async function ExtensionActivitiesPage() {
  const { data, error } = await getPublicExtensionActivities<ExtensionActivity>();
  return <ExtensionActivitiesView initialActivities={data} initialError={error} />;
}
