import Link from "next/link";
import { ArrowLeft } from "lucide-react";

type PageHeaderProps = {
  title: string;
  description?: string;
  /** Detail pages: an arrow before the title that goes back to this page. */
  backHref?: string;
  backLabel?: string;
};

/**
 * Page title (Display/H1) and its one-line description. Every page uses this,
 * list and detail pages alike, so titles look the same across the portal.
 */
export function PageHeader({ title, description, backHref, backLabel = "Back" }: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-3">
      <h1 className="flex items-center gap-3 text-[28px] leading-[1.3] font-bold text-heading sm:text-[32px]">
        {backHref && (
          <Link href={backHref} aria-label={backLabel} className="grid size-9 shrink-0 place-items-center rounded-lg text-heading hover:bg-white">
            <ArrowLeft aria-hidden className="size-6" strokeWidth={2.5} />
          </Link>
        )}
        {title}
      </h1>
      {description && <p className="text-base leading-5 text-slate-900">{description}</p>}
    </header>
  );
}

/** "Back" for pages whose header is a profile card rather than a title (student, mentor). */
export function BackLink({ href, label = "Back" }: { href: string; label?: string }) {
  return (
    <Link href={href} className="inline-flex w-fit items-center gap-2 rounded-lg text-base leading-6 font-medium text-heading hover:text-primary">
      <ArrowLeft aria-hidden className="size-5" strokeWidth={2.5} />
      {label}
    </Link>
  );
}
