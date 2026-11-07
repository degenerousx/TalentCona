import type { Metadata } from "next";
import MentorAssign from "../../../_components/mentors/MentorAssign";

type Params = { params: Promise<{ mentorId: string }> };

export function generateMetadata(): Metadata {
  return { title: "Assign Mentor to Program · TalentCona" };
}

export default async function MentorAssignPage({ params }: Params) {
  const { mentorId } = await params;
  return <MentorAssign mentorUserId={mentorId} />;
}
