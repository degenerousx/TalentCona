import type { Metadata } from "next";
import { SessionEndedPage } from "../../_components/SessionPages";

type Props = { params: Promise<{ sessionId: string }> };

export const metadata: Metadata = { title: "Session ended · Sessions" };

export default async function Page({ params }: Props) {
  return <SessionEndedPage sessionId={(await params).sessionId} />;
}
