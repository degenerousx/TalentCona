import { Clock } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { SessionsView } from "./_components/SessionsView";

export const metadata = { title: "Mentorship Sessions" };

export default function Page() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeader title="Mentorship Sessions" description="Manage bookings and provide feedback" />
        <ButtonLink href="/sessions/availability" variant="outline" icon={<Clock aria-hidden className="size-4" />}>
          My Availability
        </ButtonLink>
      </div>
      <SessionsView />
    </div>
  );
}
