import type { Metadata } from "next";
import { AdminNav } from "@/components/admin-nav";
import { requireAdminPage } from "@/lib/admin-guard";

export const metadata: Metadata = { title: "Администрирование" };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdminPage();

  return (
    <div>
      <h1 className="mb-6 text-3xl font-semibold">Администрирование</h1>
      <AdminNav />
      {children}
    </div>
  );
}
