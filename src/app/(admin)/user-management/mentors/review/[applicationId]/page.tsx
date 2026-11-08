import type { Metadata } from "next";
import MentorReview from "../../../_components/mentors/MentorReview";

type Params = { params: Promise<{ applicationId: string }> };

export const metadata: Metadata = { title: "Mentor Details · TalentCona" };

/** `applicationId` is the applicant's `mentorUserId` — the id the decision endpoints take. */
export default async function MentorReviewPage({ params }: Params) {
  return <MentorReview mentorUserId={(await params).applicationId} />;
}
