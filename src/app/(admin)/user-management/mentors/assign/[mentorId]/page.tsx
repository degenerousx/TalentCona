import type { Metadata } from "next";
import MentorAssign from "../../../_components/mentors/MentorAssign";

type Params = { params: Promise<{ mentorId: string }> };

export const metadata: Metadata = { title: "Assign Mentor · TalentCona" };

/** `mentorId` is the mentor's `mentorUserId`. */
export default async function MentorAssignPage({ params }: Params) {
  return <MentorAssign mentorUserId={(await params).mentorId} />;
}
