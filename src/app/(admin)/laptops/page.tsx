import { PageHeader } from "@/components/ui/PageHeader";
import { LaptopsView } from "./_components/LaptopsView";

export const metadata = {
  title: "Laptops",
  description: "Manage Talent Cona laptop inventory, pricing, and publication status.",
};

export default function Page() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Laptops" description="Manage transactions, wallets, and loan repayments" />
      <LaptopsView />
    </div>
  );
}
