import type { Metadata } from "next";
import { EditProgramPage } from "../../_components/ProgramPages";

type Props = { params: Promise<{ programId: string }> };

// The program's name replaces this once it loads (see ProgramPages).
export const metadata: Metadata = { title: "Edit Program · Manage Programs" };

export default async function EditPage({ params }: Props) {
  const { programId } = await params;
  return <EditProgramPage programId={programId} />;
}
