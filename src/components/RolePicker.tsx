"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Banknote, Building2, Calculator, CalendarDays, Check, ScanSearch, ShieldCheck, Store } from "lucide-react";
import { useApp } from "@/lib/store";
import { dmy } from "@/lib/format";
import { CN, COUNTERS, DEPTS, OFF, ROLES, type RoleKey } from "@/lib/masters";
import { closedDay, ctr, exceptions } from "@/lib/sel";
import { getDesk, setDesk } from "@/lib/session";
import { Field, Select, cx } from "./ui";
import { Seal } from "./AppShell";

export const ROLE_LOOK: Record<RoleKey, { I: React.ElementType; tile: string }> = {
  department: { I: Building2, tile: "bg-navy-50 text-navy-600" },
  teller: { I: Store, tile: "bg-emerald-50 text-emerald-700" },
  cashier: { I: Banknote, tile: "bg-amber-50 text-amber-700" },
  accountant: { I: Calculator, tile: "bg-violet-50 text-violet-700" },
  supervisor: { I: ShieldCheck, tile: "bg-rose-100 text-rose-700" },
};

/** Entry screen: pick the desk (role) to work at, with the options that desk needs, then open its dashboard. */
export function RolePicker() {
  const { s } = useApp();
  const router = useRouter();
  const [last] = useState(getDesk);
  const [role, setRole] = useState<RoleKey>(last?.role ?? "department");
  const [dept, setDept] = useState(last?.dept ?? DEPTS[0]);
  const [counter, setCounter] = useState(last?.counter ?? "C1");

  const d = s.today;
  const today = s.challans.filter((c) => c.date === d);
  const live: Record<RoleKey, string> = {
    department: `${today.length} challans issued today`,
    teller: `${today.filter((c) => c.status === "Unpaid").length} challans waiting to be paid`,
    cashier: `${COUNTERS.filter((k) => !ctr(s, d, k).closed).length} of ${COUNTERS.length} counters open`,
    accountant: `${s.refunds.filter((r) => r.state === "Approved").length} refunds to pay`,
    supervisor: `${s.refunds.filter((r) => r.state === "Requested").length} approvals · ${exceptions(s).length} exceptions`,
  };
  const sel = ROLES.find((r) => r.key === role)!;
  const who = role === "department" ? `${OFF[dept]?.name} · ${OFF[dept]?.id}` : role === "teller" ? `${CN[counter]} teller` : sel.user;
  const { I: SelIcon, tile: selTile } = ROLE_LOOK[role];

  const go = () => {
    setDesk({ role, ...(role === "department" ? { dept } : {}), ...(role === "teller" ? { counter } : {}) });
    router.push("/" + role);
  };

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-[1200px] items-center gap-3 px-5 pt-6 sm:px-8">
        <Seal size={40} />
        <div className="leading-tight">
          <div className="text-[15px] font-bold text-slate-900">e-Challan</div>
          <div className="text-[11.5px] text-slate-500">Garo Hills Autonomous District Council · Tura</div>
        </div>
        <span className="ml-auto hidden items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 sm:inline-flex">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" /> Demo · dummy data
        </span>
      </header>

      <main className="mx-auto max-w-[1200px] px-5 pb-16 pt-10 sm:px-8 sm:pt-14">
        <div className="reveal is-in max-w-2xl">
          <p className="text-[14px] font-semibold text-[#bf4800]">Office use only</p>
          <h1 className="mt-2 text-[34px] font-semibold leading-[1.08] tracking-[-0.03em] text-slate-900 sm:text-[48px]">Choose your desk.</h1>
          <p className="mt-3 text-[17px] leading-[1.47] tracking-[-0.022em] text-slate-600">
            Each desk opens with its own dashboard and only the work that role does. You can switch desks any time from the sidebar.
          </p>
        </div>

        <div className="mt-10 grid items-start gap-6 lg:grid-cols-[1fr_360px]">
          {/* role cards */}
          <div role="radiogroup" aria-label="Desk" className="grid gap-3 sm:grid-cols-2">
            {ROLES.map((r, i) => {
              const { I, tile } = ROLE_LOOK[r.key];
              const on = r.key === role;
              return (
                <button
                  key={r.key}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setRole(r.key)}
                  onDoubleClick={go}
                  style={{ animationDelay: `${i * 60}ms` }}
                  className={cx(
                    "anim-fade-up group relative flex min-h-[148px] cursor-pointer flex-col rounded-[18px] border bg-white p-5 text-left transition-[border-color,box-shadow,transform] duration-200 active:scale-[0.985]",
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
                    on ? "border-brand-600 shadow-[0_0_0_3px_rgba(0,113,227,.18)]" : "border-black/[.06] hover:border-black/[.14]",
                    i === ROLES.length - 1 && "sm:col-span-2",
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className={cx("flex h-11 w-11 items-center justify-center rounded-[12px]", tile)}><I size={20} /></span>
                    <span className={cx("flex h-6 w-6 items-center justify-center rounded-full border transition-colors", on ? "border-brand-600 bg-brand-600 text-white" : "border-slate-300 text-transparent")}>
                      <Check size={14} strokeWidth={3} />
                    </span>
                  </div>
                  <div className="mt-4 text-[17px] font-semibold tracking-[-0.02em] text-slate-900">{r.label}</div>
                  <div className="text-[12.5px] font-medium text-slate-500">{r.user}</div>
                  <p className="mt-2 text-[13.5px] leading-snug text-slate-600">{r.desc}</p>
                  <div className="mt-auto pt-3 text-[12.5px] font-medium text-navy-600">{live[r.key]}</div>
                </button>
              );
            })}
          </div>

          {/* sign-in panel */}
          <aside className="anim-fade-up rounded-[22px] bg-white p-6 lg:sticky lg:top-6" style={{ animationDelay: "200ms" }}>
            <div className="flex items-center gap-3">
              <span className={cx("flex h-12 w-12 items-center justify-center rounded-[14px]", selTile)}><SelIcon size={22} /></span>
              <div className="min-w-0">
                <div className="text-[12px] text-slate-500">Sign in to</div>
                <div className="truncate text-[20px] font-semibold tracking-[-0.02em] text-slate-900">{sel.label} desk</div>
              </div>
            </div>

            <div className="mt-6 space-y-4">
              {role === "department" && (
                <Field label="Department" htmlFor="rp-dept">
                  <Select id="rp-dept" value={dept} onChange={(e) => setDept(e.target.value)}>
                    {DEPTS.map((x) => <option key={x}>{x}</option>)}
                  </Select>
                </Field>
              )}
              {role === "teller" && (
                <Field label="Cash counter" htmlFor="rp-ctr">
                  <Select id="rp-ctr" value={counter} onChange={(e) => setCounter(e.target.value)}>
                    {COUNTERS.map((k) => <option key={k} value={k}>{CN[k]}{ctr(s, d, k).closed ? " (closed)" : ""}</option>)}
                  </Select>
                </Field>
              )}
              <div className="rounded-[14px] bg-slate-50 p-4 text-[13.5px]">
                <div className="flex justify-between gap-3"><span className="text-slate-500">Signed in as</span><span className="truncate text-right font-medium text-slate-900">{who}</span></div>
                <div className="mt-2 flex justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 text-slate-500"><CalendarDays size={14} /> Business date</span>
                  <span className="num font-medium text-slate-900">{dmy(d)}{closedDay(s, d) ? " · closed" : ""}</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={go}
              className="mt-6 inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-brand-700 text-[16px] font-medium text-white transition-[transform,background-color] duration-200 hover:bg-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 active:scale-[0.97]"
            >
              Open {sel.label} desk <ArrowRight size={17} />
            </button>
            <p className="mt-3 text-center text-[12px] text-slate-500">Demo sign-in: no password needed.</p>

            <Link href="/verify" className="mt-5 flex items-center justify-center gap-2 border-t border-slate-200 pt-4 text-[13.5px] font-medium text-navy-600 hover:underline">
              <ScanSearch size={15} /> Just verify a challan
            </Link>
          </aside>
        </div>
      </main>
    </div>
  );
}
