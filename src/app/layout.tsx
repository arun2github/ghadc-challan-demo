import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { AppProvider } from "@/lib/store";
import { AppShell } from "@/components/AppShell";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "e-Challan System | GHADC, Tura",
  description: "Garo Hills Autonomous District Council – e-Challan System (demo with dummy data)",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: the theme script below may add class="dark" before React hydrates
    <html lang="en" className={`${inter.variable} h-full antialiased`} suppressHydrationWarning>
      {/* suppressHydrationWarning: browser extensions (e.g. ColorZilla) inject attributes on <body> */}
      <body className="flex min-h-full flex-col font-sans text-[15px] leading-[1.47] text-slate-900" suppressHydrationWarning>
        {/* apply the saved light/dark theme before first paint (no flash) */}
        <Script id="theme-init" strategy="beforeInteractive">{`try{if(localStorage.getItem("ghadc_theme")==="dark")document.documentElement.classList.add("dark")}catch(e){}`}</Script>
        <AppProvider>
          <AppShell>{children}</AppShell>
        </AppProvider>
      </body>
    </html>
  );
}
