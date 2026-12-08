import type { Metadata } from "next";
import MentorReview from "../../../_components/mentors/MentorReview";

type Params = { params: Promise<{ applicationId: string }> };

export const metadata: Metadata = { title: "Mentor Details · TalentCona" };

/** `applicationId` is the mentor's user id — the id every `/mentors/admin/:mentorId` endpoint takes. */
export default async function MentorReviewPage({ params }: Params) {
  return <MentorReview mentorId={(await params).applicationId} />;
}
