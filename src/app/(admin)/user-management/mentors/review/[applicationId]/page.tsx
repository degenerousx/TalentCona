import type { Metadata } from "next";
import MentorReview from "../../../_components/mentors/MentorReview";

type Params = { params: Promise<{ applicationId: string }> };

export function generateMetadata(): Metadata {
  return { title: "Mentor Application Review · TalentCona" };
}

export default async function MentorReviewPage({ params }: Params) {
  const { applicationId } = await params;
  return <MentorReview mentorUserId={applicationId} />;
}
