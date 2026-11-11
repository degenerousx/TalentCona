import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/PageHeader";
import { AvailabilityView } from "../_components/AvailabilityView";

export const metadata: Metadata = { title: "My Availability · Sessions" };

export default function Page() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="My Availability" description="Set the weekly times you can take mentorship sessions" />
      <AvailabilityView />
    </div>
  );
}
