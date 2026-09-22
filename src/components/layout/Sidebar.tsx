"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Icon } from "@iconify/react";
import { NAV_ITEMS } from "@/config/navigation";

// Logout icon exported from Figma (library icon "Icon=Logout", not on Iconify).
const LOGOUT_ICON = {
  width: 24,
  height: 24,
  body: '<path d="M10 12L19 12M17 14L19 12L17 10M15 16L15 19C15 20.1046 14.1046 21 13 21L7 21C5.89543 21 5 20.1046 5 19L5 5C5 3.89543 5.89543 3 7 3L13 3C14.1046 3 15 3.89543 15 5L15 8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>',
};

export default function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={`relative flex h-full shrink-0 flex-col border-r border-[#efefef] bg-white py-8 transition-[width] duration-200 ${
        collapsed ? "w-24" : "w-67"
      }`}
    >
      {/* Menu scrolls on short screens; Logout below stays fixed at the bottom. */}
      <nav className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-5 scrollbar-thin">
        {NAV_ITEMS.map((item) => {
          const active = pathname.startsWith(item.href);
          const className = `flex h-14 shrink-0 items-center gap-4 rounded-lg px-4 text-base transition-colors ${
            collapsed ? "justify-center" : ""
          } ${
            active
              ? "bg-primary font-semibold text-white"
              : "text-slate-900 hover:bg-slate-100"
          } ${item.enabled ? "" : "cursor-default"}`;

          const content = (
            <>
              <Icon icon={item.icon} className="size-6 shrink-0" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </>
          );

          // Disabled items render as plain elements so clicking does nothing.
          return item.enabled ? (
            <Link key={item.href} href={item.href} className={className} title={item.label}>
              {content}
            </Link>
          ) : (
            <div key={item.href} className={className} title={item.label} aria-disabled="true">
              {content}
            </div>
          );
        })}
      </nav>

      <div className="shrink-0 px-5 pt-6">
        <button
          type="button"
          className={`flex h-14 w-full items-center gap-4 rounded-lg bg-danger px-4 text-base text-white ${
            collapsed ? "justify-center" : ""
          }`}
        >
          <Icon icon={LOGOUT_ICON} className="size-6 shrink-0" />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>

      <button
        type="button"
        onClick={() => setCollapsed((c) => !c)}
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        className="absolute top-60 -right-4 z-10 flex size-10 items-center justify-center rounded-full bg-primary text-white"
      >
        <Icon icon="cuida:sidebar-collapse-outline" className="size-6" />
      </button>
    </aside>
  );
}
