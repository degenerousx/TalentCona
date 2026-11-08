import type { Metadata } from "next";
import { AssessmentPage } from "../../../_components/ProgramPages";

type Props = { params: Promise<{ programId: string; moduleId: string }> };

export const metadata: Metadata = { title: "Assessment Preview · Manage Programs" };

/** Preview of the learner test, built from the module's real MCQs. */
export default async function Page({ params }: Props) {
  const { programId, moduleId } = await params;
  return <AssessmentPage programId={programId} moduleId={moduleId} />;
}
