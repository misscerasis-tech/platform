import { Dashboard } from "@/components/dashboard";
import { seedWorkspace } from "@/lib/seed";

export default function Home() {
  return <Dashboard workspace={seedWorkspace} />;
}

