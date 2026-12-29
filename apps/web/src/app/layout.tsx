import type { ReactNode } from "react";
import "./globals.css";
import { AppHeader } from "@/components/shell/app-header";
import { ToastProvider } from "@/components/ui";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <body className="min-h-screen bg-slate-50 text-slate-900">
        <ToastProvider>
          <AppHeader />
          {children}
        </ToastProvider>
      </body>
    </html>
  );
}
