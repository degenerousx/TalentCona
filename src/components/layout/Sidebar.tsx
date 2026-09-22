"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Icon } from "@iconify/react";
import { NAV_ITEMS } from "@/config/navigation";

export default function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={`relative flex shrink-0 flex-col justify-between border-r border-slate-200 bg-white px-5 py-8 transition-[width] duration-200 ${
        collapsed ? "w-24" : "w-[268px]"
      }`}
    >
      <nav className="flex flex-col gap-1">
        {NAV_ITEMS.map((item) => {
          const active = pathname.startsWith(item.href);
          const className = `flex h-14 items-center gap-4 rounded-lg px-4 text-base transition-colors ${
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

      <button
        type="button"
        className={`flex h-14 items-center gap-4 rounded-lg bg-danger px-4 text-white ${
          collapsed ? "justify-center" : ""
        }`}
      >
        <Icon icon="solar:logout-2-outline" className="size-6 shrink-0" />
        {!collapsed && <span>Logout</span>}
      </button>

      <button
        type="button"
        onClick={() => setCollapsed((c) => !c)}
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        className="absolute top-60 -right-5 flex size-10 items-center justify-center rounded-full bg-primary text-white"
      >
        <Icon icon="cuida:sidebar-collapse-outline" className="size-6" />
      </button>
    </aside>
  );
}
