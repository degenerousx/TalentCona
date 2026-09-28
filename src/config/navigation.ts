/**
 * Sidebar menu — single source of truth.
 *
 * Every item is DISABLED by default: it shows in the sidebar but does nothing
 * when clicked. When your module is ready, flip `enabled` to `true` for your
 * item only (keep that change in its own small commit to avoid conflicts).
 *
 * Icons are Iconify names taken straight from the Figma layer names.
 * Browse more at https://icon-sets.iconify.design
 */
export type NavItem = {
  label: string;
  href: string;
  icon: string;
  enabled: boolean;
};

export const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: "material-symbols:dashboard-outline", enabled: false },
  { label: "User Management", href: "/user-management", icon: "solar:user-linear", enabled: false },
  { label: "Admin Management", href: "/admin-management", icon: "mingcute:user-star-line", enabled: false },
  { label: "My Mentees", href: "/my-mentees", icon: "lucide:calendar", enabled: true },
  { label: "Sessions", href: "/sessions", icon: "simple-icons:codementor", enabled: true },
  { label: "Admissions & Routing", href: "/admissions-routing", icon: "carbon:task-complete", enabled: true },
  { label: "Manage Programs", href: "/manage-programs", icon: "mynaui:academic-hat", enabled: true },
  { label: "Talent Corner", href: "/talent-corner", icon: "mingcute:sparkles-line", enabled: true },
  { label: "Financial Ops", href: "/financial-ops", icon: "iconoir:wallet", enabled: false },
  { label: "Laptops", href: "/laptops", icon: "ic:baseline-laptop", enabled: false },
  { label: "Communities", href: "/communities", icon: "fluent:people-community-24-regular", enabled: true },
  { label: "Referrals", href: "/referrals", icon: "tabler:transfer", enabled: false },
  { label: "Reports & Insights", href: "/reports-insights", icon: "iconoir:stats-report", enabled: true },
];
