"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "./providers";
import {
  LayoutDashboard,
  FolderOpen,
  Star,
  Bot,
  Settings,
  Sun,
  Moon,
  Menu,
  X,
  Sparkles,
} from "lucide-react";

const navItems = [
  { href: "/", label: "الرئيسية", icon: LayoutDashboard },
  { href: "/categories", label: "التصنيفات", icon: FolderOpen },
  { href: "/favorites", label: "المفضلة", icon: Star },
  { href: "/ai-assistant", label: "المساعد الذكي", icon: Bot },
  { href: "/settings", label: "الإعدادات", icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  const sidebarContent = (
    <>
      {/* Logo */}
      <div className="p-6 border-b border-slate-200 dark:border-slate-700">
        <Link href="/" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900 dark:text-white">
              Prompt RKN
            </h1>
            <p className="text-[10px] text-indigo-500 font-semibold tracking-wider">
              PRO
            </p>
          </div>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`
                sidebar-link flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium
                ${
                  active
                    ? "active"
                    : "text-slate-600 dark:text-slate-400"
                }
              `}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Bottom */}
      <div className="p-4 border-t border-slate-200 dark:border-slate-700 space-y-3">
        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 w-full transition-colors"
        >
          {theme === "light" ? (
            <>
              <Moon className="w-5 h-5" />
              <span>الوضع الداكن</span>
            </>
          ) : (
            <>
              <Sun className="w-5 h-5" />
              <span>الوضع الفاتح</span>
            </>
          )}
        </button>

        <div className="text-[11px] text-slate-400 dark:text-slate-600 text-center">
          Prompt RKN Pro v2.0
        </div>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        onClick={() => setMobileOpen(!mobileOpen)}
        className="fixed top-4 right-4 z-50 lg:hidden bg-white dark:bg-slate-800 p-2.5 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700"
      >
        {mobileOpen ? (
          <X className="w-5 h-5 text-slate-700 dark:text-slate-300" />
        ) : (
          <Menu className="w-5 h-5 text-slate-700 dark:text-slate-300" />
        )}
      </button>

      {/* Mobile Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-30 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Mobile Sidebar */}
      <aside
        className={`
          fixed top-0 right-0 h-full w-72 bg-white dark:bg-slate-900 z-40 flex flex-col
          border-l border-slate-200 dark:border-slate-700
          transition-transform duration-300 lg:hidden
          ${mobileOpen ? "translate-x-0" : "translate-x-full"}
        `}
      >
        {sidebarContent}
      </aside>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-72 min-h-screen bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-700 flex-col sticky top-0 h-screen">
        {sidebarContent}
      </aside>
    </>
  );
}
