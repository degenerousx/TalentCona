import type { Metadata } from "next";
import { MenteeProfile } from "../_components/MenteeProfile";

type Props = { params: Promise<{ menteeId: string }> };

export const metadata: Metadata = { title: "Mentee · My Mentees" };

/** `menteeId` is the mentor assignment id; the mentee loads in the browser (see api.ts). */
export default async function MenteePage({ params }: Props) {
  return <MenteeProfile menteeId={(await params).menteeId} />;
}
