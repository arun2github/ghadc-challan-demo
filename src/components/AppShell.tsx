"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, RotateCcw, X } from "lucide-react";
import { useApp } from "@/lib/store";
import { dmy } from "@/lib/format";
import { ROLES } from "@/lib/masters";
import { Confirm, ConfirmState, cx } from "./ui";

const NAV = [{ href: "/", label: "Home" }, ...ROLES.map((r) => ({ href: "/" + r.key, label: r.label })), { href: "/verify", label: "Verify Challan" }];

/** Set to "/ghadc-logo.png" after placing the official seal in /public. */
const LOGO_SRC: string | null = null;

export function Seal({ size = 52 }: { size?: number }) {
  if (LOGO_SRC)
    // eslint-disable-next-line @next/next/no-img-element -- small static logo
    return <img src={LOGO_SRC} alt="GHADC seal" width={size} height={size} className="shrink-0 object-contain" style={{ width: size, height: size }} />;
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-label="GHADC seal" role="img" className="shrink-0">
      <circle cx="32" cy="32" r="31" fill="#1b2f57" />
      <circle cx="32" cy="32" r="26.5" fill="none" stroke="#c9a227" strokeWidth="2" />
      <circle cx="32" cy="32" r="21" fill="#fff" />
      <path d="M20 40c3-9 7-14 12-14s9 5 12 14" fill="none" stroke="#1b2f57" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M24 30l8-9 8 9" fill="none" stroke="#c9a227" strokeWidth="2.4" strokeLinejoin="round" />
      <text x="32" y="48" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#1b2f57" fontFamily="sans-serif">GHADC</text>
    </svg>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { s, reset, toast } = useApp();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState<ConfirmState>(null);
  const active = (h: string) => (h === "/" ? path === "/" : path.startsWith(h));
  const role = ROLES.find((r) => path.startsWith("/" + r.key));

  return (
    <>
      {/* Utility strip */}
      <div className="bg-site-dark text-[12px] text-white/75 print:hidden">
        <div className="mx-auto flex h-8 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <span className="truncate">Government of Meghalaya · Garo Hills Autonomous District Council, Tura</span>
          <div className="flex shrink-0 items-center gap-4">
            <span className="hidden sm:inline">
              Business date: <b className="font-semibold text-white">{dmy(s.today)}</b>
            </span>
            <button
              type="button"
              onClick={() => setConfirm({ msg: "Reset all demo data back to the starting sample?", label: "Reset demo", danger: true, onYes: () => { reset(); toast("Demo data reset"); } })}
              className="inline-flex cursor-pointer items-center gap-1 underline-offset-2 hover:text-white hover:underline"
            >
              <RotateCcw size={12} /> Reset demo
            </button>
          </div>
        </div>
      </div>

      {/* Brand header */}
      <header className="border-b border-slate-200 bg-white print:hidden">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" className="flex min-w-0 items-center gap-3">
            <Seal />
            <div className="min-w-0 leading-tight">
              <div className="truncate text-[17px] font-medium text-site-dark sm:text-lg">Garo Hills Autonomous District Council</div>
              <div className="text-[13px] font-semibold uppercase tracking-[0.14em] text-navy-600">e-Challan System</div>
            </div>
          </Link>
          <div className="hidden items-center gap-3 md:flex">
            {role ? (
              <div className="text-right leading-tight">
                <div className="text-[11px] uppercase tracking-wide text-slate-500">Signed in as</div>
                <div className="text-sm font-semibold text-navy-800">{role.user}</div>
              </div>
            ) : (
              <span className="rounded-full bg-gold-50 px-3 py-1 text-xs font-semibold text-gold-700 ring-1 ring-amber-200">Demo · dummy data</span>
            )}
          </div>
          <button type="button" aria-label="Open menu" onClick={() => setOpen((o) => !o)} className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-md border border-slate-300 text-navy-800 md:hidden">
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </header>

      {/* Role navigation */}
      <nav aria-label="Main" className={cx("sticky top-0 z-40 border-b-[3px] border-gold-500 bg-navy-800 print:hidden", !open && "max-md:hidden")}>
        <div className="mx-auto flex max-w-7xl flex-col px-2 sm:px-4 md:flex-row md:overflow-x-auto md:overflow-y-hidden">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              onClick={() => setOpen(false)}
              aria-current={active(n.href) ? "page" : undefined}
              className={cx(
                "relative whitespace-nowrap px-4 py-3 text-sm font-medium transition-colors",
                active(n.href) ? "bg-navy-900/60 text-white md:after:absolute md:after:inset-x-4 md:after:bottom-0 md:after:h-[3px] md:after:rounded-t md:after:bg-gold-500" : "text-white/75 hover:bg-white/5 hover:text-white",
              )}
            >
              {n.label}
            </Link>
          ))}
        </div>
      </nav>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">{children}</main>

      <footer className="mt-8 bg-site-dark text-white/70 print:hidden">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-[13px] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <div className="font-medium text-white">Garo Hills Autonomous District Council, Tura</div>
            <div>Payments are accepted only at the GHADC cash counters, Tura office.</div>
          </div>
          <div className="sm:text-right">e-Challan System · Demonstration build (dummy data, no database)</div>
        </div>
      </footer>

      <Confirm state={confirm} onClose={() => setConfirm(null)} />
    </>
  );
}
