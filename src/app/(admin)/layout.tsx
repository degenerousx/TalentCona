import Header from "@/components/layout/Header";
import Sidebar from "@/components/layout/Sidebar";

/** Shared shell (header + sidebar) for every admin module. Don't edit per-module. */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen flex-col">
      <Header />
      <div className="flex min-h-0 flex-1">
        <Sidebar />
        <main className="flex-1 overflow-y-auto px-12 py-8">{children}</main>
      </div>
    </div>
  );
}
