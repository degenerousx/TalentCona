import type { Metadata } from "next";
import { Suspense } from "react";
import AuthShell from "../_components/AuthShell";
import AcceptInviteForm from "../_components/AcceptInviteForm";

export const metadata: Metadata = {
  title: "Accept Invitation · TalentCona",
};

export default function AcceptInvitePage() {
  return (
    <AuthShell
      illustration={{ src: "/images/forgot-password-illustration.webp", width: 1142, height: 1222 }}
      cardTop={303}
      cardHeight={417.99}
    >
      {/* AcceptInviteForm reads ?token= (useSearchParams), which needs a Suspense boundary. */}
      <Suspense>
        <AcceptInviteForm />
      </Suspense>
    </AuthShell>
  );
}
