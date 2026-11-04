import type { Metadata } from "next";
import ProgramDetail from "../../_components/students/ProgramDetail";

type Params = { params: Promise<{ studentId: string; enrollmentId: string }> };

export const metadata: Metadata = { title: "Student Program · User Management · TalentCona" };

/** One of the student's program enrollments (`enrollmentId`, not the program's id). */
export default async function ProgramPage({ params }: Params) {
  const { studentId, enrollmentId } = await params;
  return <ProgramDetail studentId={studentId} enrollmentId={enrollmentId} />;
}
