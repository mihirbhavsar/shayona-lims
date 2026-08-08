"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard,
  Users,
  ClipboardList,
  TestTube2,
  FileCheck2,
  Settings2,
  ChevronDown,
  Microscope,
  ShieldCheck,
  Printer,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getMastersByCategory, MASTER_CATEGORY_LABELS } from "@/lib/masters-config";

const mainNav = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/patients", label: "Patients", icon: Users },
  { href: "/orders/new", label: "Sample Registration", icon: ClipboardList },
  { href: "/samples", label: "Sample Tracking", icon: TestTube2 },
  { href: "/authorization", label: "Authorization", icon: FileCheck2 },
];

const settingsNav = [
  { href: "/masters/test-catalog", label: "Test Catalog", icon: Microscope },
  { href: "/masters/roles", label: "Roles & Permissions", icon: ShieldCheck },
  { href: "/masters/users", label: "User Master", icon: Users },
  { href: "/masters/barcode-config", label: "Barcode Config", icon: Printer },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [mastersOpen, setMastersOpen] = useState(pathname.startsWith("/masters"));
  const grouped = getMastersByCategory();

  return (
    <aside className="flex w-64 shrink-0 flex-col bg-slate-900 text-slate-200">
      <div className="flex items-center gap-2 border-b border-slate-800 px-5 py-4">
        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-cyan-600 font-bold text-white">
          S
        </div>
        <div>
          <div className="text-sm font-semibold text-white">Shayona LIMS</div>
          <div className="text-[11px] text-slate-400">Laboratory Mgmt System</div>
        </div>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4 text-sm">
        {mainNav.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-2.5 rounded-md px-3 py-2 transition-colors",
                active ? "bg-cyan-700 text-white" : "text-slate-300 hover:bg-slate-800 hover:text-white"
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}

        <div className="my-3 border-t border-slate-800" />

        {settingsNav.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-2.5 rounded-md px-3 py-2 transition-colors",
                active ? "bg-cyan-700 text-white" : "text-slate-300 hover:bg-slate-800 hover:text-white"
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}

        <button
          onClick={() => setMastersOpen((v) => !v)}
          className="mt-1 flex w-full items-center justify-between rounded-md px-3 py-2 text-slate-300 hover:bg-slate-800 hover:text-white"
        >
          <span className="flex items-center gap-2.5">
            <Settings2 className="h-4 w-4" />
            Masters
          </span>
          <ChevronDown className={cn("h-4 w-4 transition-transform", mastersOpen && "rotate-180")} />
        </button>

        {mastersOpen && (
          <div className="ml-2 space-y-3 border-l border-slate-800 pl-3 pt-1">
            {(Object.keys(grouped) as (keyof typeof grouped)[]).map((cat) => (
              <div key={cat}>
                <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  {MASTER_CATEGORY_LABELS[cat]}
                </div>
                {grouped[cat].map((m) => {
                  const href = `/masters/${m.slug}`;
                  const active = pathname === href;
                  return (
                    <Link
                      key={m.slug}
                      href={href}
                      className={cn(
                        "block rounded-md px-2 py-1.5 text-[13px] transition-colors",
                        active ? "bg-cyan-700 text-white" : "text-slate-300 hover:bg-slate-800 hover:text-white"
                      )}
                    >
                      {m.pluralLabel}
                    </Link>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </nav>
    </aside>
  );
}
