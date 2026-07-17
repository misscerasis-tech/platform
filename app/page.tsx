import { Dashboard } from "@/components/dashboard";
import { getDashboardWorkspace } from "@/lib/db/workspace";

export const dynamic = "force-dynamic";

export default async function Home() {
  const workspace = await getDashboardWorkspace();
  return <Dashboard workspace={workspace} />;
}
