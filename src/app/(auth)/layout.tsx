/**
 * Sign-in, forgot and reset password: no admin header or sidebar. The document
 * never scrolls (see the root layout), so this box scrolls on small screens
 * where the auth artboard is taller than the viewport.
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <div className="h-dvh overflow-y-auto">{children}</div>;
}
