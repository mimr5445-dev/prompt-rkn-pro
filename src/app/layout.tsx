import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { ThemeProvider, ToastProvider } from "@/components/providers";
import Sidebar from "@/components/sidebar";

export const metadata: Metadata = {
  title: "Prompt RKN Pro",
  description: "مدير برومبتات عربي ذكي - نظّم مكتبتك من البرومبتات",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;500;600;700;800;900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 antialiased">
        <ThemeProvider>
          <ToastProvider>
            <div className="flex min-h-screen">
              <Sidebar />
              <main className="flex-1 min-h-screen">
                <div className="p-4 lg:p-8 pt-16 lg:pt-8 max-w-7xl mx-auto">
                  {children}
                </div>
              </main>
            </div>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
