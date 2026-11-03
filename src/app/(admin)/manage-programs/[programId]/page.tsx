import type { Metadata } from "next";
import Link from "next/link";
import { ProgramDetailPage } from "../_components/ProgramPages";

type Props = { params: Promise<{ programId: string }> };

// The program's name replaces this once it loads (see ProgramPages).
export const metadata: Metadata = { title: "Program · Manage Programs" };

export default async function ProgramPage({ params }: Props) {
  const { programId } = await params;

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/manage-programs"
        className="self-start rounded text-base leading-6 font-semibold text-slate-900 hover:text-primary"
      >
        <span aria-hidden="true">← </span>Back<span className="sr-only"> to Manage Programs</span>
      </Link>

      <ProgramDetailPage programId={programId} />
    </div>
  );
}
