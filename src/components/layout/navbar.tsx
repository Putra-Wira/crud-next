"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BookOpen,
  GraduationCap,
  Users,
} from "lucide-react";
import { cn } from "@/utils/cn";

const NAV_ITEMS = [
  {
    href: "/",
    label: "Data Siswa",
    icon: Users,
    external: false,
  },
  {
    href: "/logs",
    label: "Riwayat Aktivitas",
    icon: Activity,
    external: false,
  },
  {
    href: "/docs",
    label: "API Docs",
    icon: BookOpen,
    external: true,
  },
] as const;

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-lg text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
            <GraduationCap className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <span className="block text-sm font-bold leading-tight">
              Sistem Data Siswa
            </span>
            <span className="block text-xs text-slate-500">
              CRUD • Audit Log • Telegram Bot
            </span>
          </div>
        </Link>

        <nav aria-label="Navigasi utama">
          <ul className="flex flex-wrap items-center gap-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = !item.external && pathname === item.href;

              const linkClass = cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600",
                isActive
                  ? "bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200 font-semibold"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              );

              return (
                <li key={item.href}>
                  {item.external ? (
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noreferrer"
                      className={linkClass}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      <span>{item.label}</span>
                    </a>
                  ) : (
                    <Link
                      href={item.href}
                      aria-current={isActive ? "page" : undefined}
                      className={linkClass}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      <span>{item.label}</span>
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </header>
  );
}
