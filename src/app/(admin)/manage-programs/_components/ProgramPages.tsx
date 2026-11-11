"use client";

import { useEffect } from "react";
import { SearchX } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState, LoadingState, QueryState } from "@/components/ui/States";
import { useProgram } from "./api";
import { AssessmentView } from "./AssessmentView";
import { ProgramDetailView } from "./ProgramDetailView";
import { ProgramWizard } from "./ProgramWizard";

/**
 * Client entry points for the /manage-programs/[programId] routes. Program
 * data can only be loaded in the browser (the admin's session lives there),
 * so the page files stay thin and hand the id over to these.
 */

/** Browser tab title once the program has loaded (pages can't set it server-side). */
function useTitle(title: string | undefined) {
  useEffect(() => {
    if (title) document.title = title;
  }, [title]);
}

export function ProgramDetailPage({ programId }: { programId: string }) {
  const program = useProgram(programId);
  useTitle(program.data && `${program.data.name} · Manage Programs`);
  return (
    <QueryState query={program} loading={<LoadingState variant="block" label="Loading program…" />}>
      {(data) => <ProgramDetailView program={data} />}
    </QueryState>
  );
}

export function EditProgramPage({ programId }: { programId: string }) {
  const program = useProgram(programId);
  useTitle(program.data && `Edit ${program.data.name} · Manage Programs`);
  return (
    <QueryState query={program} loading={<LoadingState variant="block" label="Loading program…" />}>
      {(data) => <ProgramWizard mode="edit" programId={programId} initial={data.draft} />}
    </QueryState>
  );
}

/** Admin preview of a module's MCQ test, built from its real questions. */
export function AssessmentPage({ programId, moduleId }: { programId: string; moduleId: string }) {
  const program = useProgram(programId);
  const backHref = `/manage-programs/${programId}`;
  return (
    <QueryState query={program} loading={<LoadingState variant="block" label="Loading assessment…" />}>
      {(data) => {
        const found = data.modulesList.find((m) => m.id === moduleId);
        if (!found || found.questions.length === 0) {
          return (
            <EmptyState
              icon={SearchX}
              title={found ? "This module has no questions yet" : "Module not found"}
              description={found ? "Add MCQs to the module to preview its test." : "It may have been deleted."}
              action={<ButtonLink href={backHref}>Back to Program</ButtonLink>}
            />
          );
        }
        return (
          <AssessmentView
            backHref={backHref}
            assessment={{
              course: data.name,
              title: `Module ${found.order} Assessment`,
              description: found.title,
              timeLimit: found.questions.reduce((sum, q) => sum + q.duration, 0) * 60,
              passingScore: found.mcqPass ?? 70,
              questions: found.questions.map((q) => ({
                id: q.id,
                prompt: q.question,
                points: q.points,
                options: q.options,
              })),
            }}
          />
        );
      }}
    </QueryState>
  );
}
