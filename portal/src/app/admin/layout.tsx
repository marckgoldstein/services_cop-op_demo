import { requireAdmin } from "@/server/session";
import { AdminNav } from "./admin-nav";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <main id="main" className="wrap">
      <AdminNav />
      {children}
    </main>
  );
}
