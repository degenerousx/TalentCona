import { useId } from "react";
import { cn } from "@/lib/cn";

/**
 * Form controls with the portal's one field style. Use these (or
 * `fieldClasses` on a control you have to build yourself) instead of styling
 * inputs per module.
 */
export const fieldClasses =
  "w-full rounded-lg border border-gray-300 bg-white px-3 text-sm leading-5 text-heading outline-none placeholder:text-slate-400 focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:cursor-not-allowed disabled:bg-gray-50 aria-invalid:border-danger";

export const labelClasses = "text-sm leading-5 font-medium text-gray-700";

/** A label, its control and an optional hint, stacked. */
export function Field({ label, hint, children, className }: { label: string; hint?: string; className?: string; children: (id: string) => React.ReactNode }) {
  const id = useId();
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className={labelClasses}>
        {label}
      </label>
      {children(id)}
      {hint && <p className="text-xs leading-4 text-slate-500">{hint}</p>}
    </div>
  );
}

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(fieldClasses, "h-[42px]", className)} {...props} />;
}

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(fieldClasses, "min-h-28 resize-y py-2.5", className)} {...props} />;
}

/** Why a save failed, shown above a form's buttons. */
export function FormError({ message }: { message: string | null | undefined }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm leading-5 text-danger">
      {message}
    </p>
  );
}
