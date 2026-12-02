import type { Metadata } from "next";
import { AdminPanel } from "@/modules/admin/components/AdminPanel";

export const metadata: Metadata = { title: { absolute: "پنل ادمین | کلینیک خیرخواه" } };

export default function AdminPage() {
  return <AdminPanel />;
}
