"use client";

import { useEffect, useState } from "react";
import { DESK_MENU, setDeskView } from "@/lib/deskNav";
import {
  AlertTriangle, ArrowRight, Ban, Banknote, BarChart3, CheckCircle2, ChevronDown, ClipboardList, Clock, FileText, Landmark, Lock, PieChart, Receipt, Store, TrendingUp, Wallet,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { dmy, prevWorkDay } from "@/lib/format";
import { CN, COUNTERS, OFF, ROLES, type RoleKey } from "@/lib/masters";
import { closedDay, ctr, exceptions, lapsed, paidAt, payable, sum } from "@/lib/sel";
import type { AppState } from "@/lib/types";
import { Kpi, cx } from "@/components/ui";
import { ChartCard, Columns, CountUp, Donut, HBars, Reveal } from "@/components/viz";

/* ---------------- helpers ---------------- */
const money = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
const HOURS = [9, 10, 11, 12, 13, 14, 15, 16, 17];
const hourLabel = (h: number) => `${h > 12 ? h - 12 : h}${h >= 12 ? "pm" : "am"}`;
const hourOf = (t?: string) => Number((t || "0").slice(0, 2));
const shortDate = (d: string) => d.slice(8, 10) + "/" + d.slice(5, 7);

/** The last `n` business days that have challans, up to and including `upTo`, oldest first. */
function lastDays(s: AppState, upTo: string, n = 7) {
  return [...new Set(s.challans.map((c) => c.date))].filter((d) => d <= upTo).sort().slice(-n);
}

/** Top 4 groups by amount plus "Others", for the donut. */
function topShare(pairs: [string, number][]) {
  const m = new Map<string, number>();
  pairs.forEach(([k, v]) => m.set(k, (m.get(k) || 0) + v));
  const sorted = [...m].sort((a, b) => b[1] - a[1]);
  const out = sorted.slice(0, 4).map(([label, value]) => ({ label: label.replace(/ (Department|Branch)$/, ""), value }));
  const rest = sorted.slice(4).reduce((a, [, v]) => a + v, 0);
  if (rest) out.push({ label: "Others", value: rest });
  return out;
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

/* ---------------- view model per desk ---------------- */
type Task = { tone: "high" | "mid" | "ok"; text: React.ReactNode };
type Stat = { k: string; v: number; fmt?: (n: number) => string; text?: string };
type Chart = { title: string; sub: string; icon: React.ReactNode; body: React.ReactNode };
type Model = { who: string; line: React.ReactNode; stats: Stat[]; tasks: Task[]; kpis: React.ReactNode; charts: [Chart, Chart] };

const empty = (msg: string) => <p className="py-10 text-center text-sm text-slate-500">{msg}</p>;

function departmentModel(s: AppState, dept: string): Model {
  const d = s.today;
  const mine = s.challans.filter((c) => c.dept === dept);
  const today = mine.filter((c) => c.date === d);
  const live = today.filter((c) => c.status !== "Cancelled");
  const paid = today.filter((c) => c.status === "Paid");
  const waiting = today.filter((c) => payable(s, c));
  const cancelled = today.filter((c) => c.status === "Cancelled");
  const days = lastDays(s, d);
  const week = mine.filter((c) => days.includes(c.date));
  const lapsedWeek = week.filter((c) => lapsed(s, c)).length;
  const rfOpen = s.refunds.filter((r) => r.dept === dept && r.state === "Requested").length;
  const rate = live.length ? Math.round((paid.length / live.length) * 100) : 0;

  const tasks: Task[] = [];
  if (closedDay(s, d)) tasks.push({ tone: "mid", text: <>Today is closed. New challans can be issued from the next business day.</> });
  if (waiting.length) tasks.push({ tone: "mid", text: <><b>{waiting.length}</b> challan{waiting.length > 1 ? "s" : ""} ({money(sum(waiting))}) waiting for payment at the counter</> });
  if (rfOpen) tasks.push({ tone: "mid", text: <><b>{rfOpen}</b> refund request{rfOpen > 1 ? "s" : ""} with the Supervisor</> });
  if (lapsedWeek) tasks.push({ tone: "high", text: <><b>{lapsedWeek}</b> challan{lapsedWeek > 1 ? "s" : ""} lapsed this week; reissue if the payer returns</> });

  return {
    who: OFF[dept]?.name ?? "Assessing Officer",
    line: <>Assessing Officer {OFF[dept]?.id} · {dept}</>,
    stats: [
      { k: "Collected today", v: sum(paid), fmt: money },
      { k: "Paid rate", v: rate, fmt: (n) => Math.round(n) + "%" },
      { k: "Challans this week", v: week.filter((c) => c.status !== "Cancelled").length },
    ],
    tasks,
    kpis: (
      <>
        <Kpi label="Generated today" value={today.length} sub={money(sum(live))} icon={<FileText size={16} />} />
        <Kpi tone="navy" label="Paid" value={paid.length} sub={money(sum(paid))} icon={<CheckCircle2 size={16} />} />
        <Kpi tone="gold" label="Awaiting payment" value={waiting.length} sub={money(sum(waiting))} icon={<Clock size={16} />} />
        <Kpi label="Cancelled" value={cancelled.length} sub={money(sum(cancelled))} icon={<Ban size={16} />} />
      </>
    ),
    charts: [
      {
        title: "Issued vs collected",
        sub: `Last ${days.length} business days · ${dept.replace(/ (Department|Branch)$/, "")}`,
        icon: <BarChart3 size={18} />,
        body: <Columns data={days.map((x) => { const l = mine.filter((c) => c.date === x); return { label: shortDate(x), a: sum(l.filter((c) => c.status === "Paid")), b: sum(l.filter((c) => c.status !== "Cancelled")) }; })} aLabel="Collected" bLabel="Issued" />,
      },
      {
        title: "Collection by service",
        sub: "Paid this week",
        icon: <PieChart size={18} />,
        body: (() => {
          const data = topShare(week.filter((c) => c.status === "Paid").flatMap((c) => c.items.map((x) => [x.name, x.amt] as [string, number])));
          return data.length ? <Donut data={data} center={money(data.reduce((a, x) => a + x.value, 0))} sub="this week" /> : empty("No payments this week");
        })(),
      },
    ],
  };
}

function tellerModel(s: AppState, k: string): Model {
  const d = s.today;
  const l = paidAt(s, d, k);
  const all = paidAt(s, d);
  const c = ctr(s, d, k);
  const h = s.hand[d + "|" + k];
  const waiting = s.challans.filter((x) => x.date === d && payable(s, x));
  const share = sum(all) ? Math.round((sum(l) / sum(all)) * 100) : 0;

  const tasks: Task[] = [];
  if (!c.closed && waiting.length) tasks.push({ tone: "mid", text: <><b>{waiting.length}</b> challan{waiting.length > 1 ? "s" : ""} ({money(sum(waiting))}) can still be paid today</> });
  if (!c.closed) tasks.push({ tone: "ok", text: <>Counter is open. Close it at the end of the day to print the statement.</> });
  if (c.closed && !h) tasks.push({ tone: "high", text: <>Counter closed at {c.at}. Hand <b>{money(sum(l))}</b> and Copy 1 slips to the Cashier.</> });
  if (h) tasks.push({ tone: "ok", text: <>Cash handed over: {money(h.counted)} at {h.at}{h.var ? <>, difference <b>{money(h.var)}</b></> : ""}</> });

  return {
    who: CN[k],
    line: <>Cash counter · GHADC office, Tura · {dmy(d)}</>,
    stats: [
      { k: "Cash in drawer", v: sum(l), fmt: money },
      { k: "Receipts", v: l.length },
      { k: "Share of all counters", v: share, fmt: (n) => Math.round(n) + "%" },
    ],
    tasks,
    kpis: (
      <>
        <Kpi label="Received today" value={l.length} sub="challans" icon={<CheckCircle2 size={16} />} />
        <Kpi tone="navy" label="Cash in drawer" value={money(sum(l))} sub={`${share}% of today's cash`} icon={<Banknote size={16} />} />
        <Kpi tone="green" label="Average receipt" value={money(l.length ? sum(l) / l.length : 0)} sub="per challan" icon={<Receipt size={16} />} />
        <Kpi tone="gold" label="Counter status" value={c.closed ? "Closed" : "Open"} sub={c.closed ? `Closed at ${c.at}` : "Accepting payments"} icon={<Lock size={16} />} />
      </>
    ),
    charts: [
      {
        title: "Cash by hour",
        sub: `${CN[k]} vs the other counters, today`,
        icon: <BarChart3 size={18} />,
        body: <Columns data={HOURS.map((hr) => ({ label: hourLabel(hr), a: sum(l.filter((x) => hourOf(x.paidTime) === hr)), b: sum(all.filter((x) => x.counter !== k && hourOf(x.paidTime) === hr)) }))} aLabel={CN[k]} bLabel="Other counters" />,
      },
      {
        title: "Receipts by department",
        sub: `${CN[k]}, today`,
        icon: <PieChart size={18} />,
        body: (() => {
          const data = topShare(l.map((x) => [x.dept, x.amt]));
          return data.length ? <Donut data={data} center={money(sum(l))} sub={`${l.length} receipts`} /> : empty("No receipts at this counter yet");
        })(),
      },
    ],
  };
}

function cashierModel(s: AppState): Model {
  const d = s.today;
  const shut = closedDay(s, d);
  const dep = s.dep[d];
  const R = COUNTERS.map((k) => { const l = paidAt(s, d, k); return { k, cl: ctr(s, d, k).closed, n: l.length, t: sum(l), h: s.hand[d + "|" + k] }; });
  const sys = R.reduce((a, r) => a + r.t, 0);
  const acc = R.reduce((a, r) => a + (r.h ? r.h.counted : 0), 0);
  const unpaid = s.challans.filter((c) => c.date === d && c.status === "Unpaid").length;
  const oldNoDep = Object.keys(s.days).filter((x) => x !== d && !s.dep[x]);

  const tasks: Task[] = [];
  const open = R.filter((r) => !r.cl), toRecv = R.filter((r) => r.cl && !r.h);
  if (open.length) tasks.push({ tone: "mid", text: <>{open.map((r) => CN[r.k]).join(", ")} still open</> });
  if (toRecv.length) tasks.push({ tone: "high", text: <>Receive cash from {toRecv.map((r) => CN[r.k]).join(", ")}</> });
  if (!shut && !open.length && !toRecv.length) tasks.push({ tone: "high", text: <>All cash received. <b>Close the day</b> ({unpaid} unpaid will lapse).</> });
  if (shut && !dep) tasks.push({ tone: "high", text: <>Day closed. <b>Record the bank deposit</b> of {money(acc)}.</> });
  if (oldNoDep.length) tasks.push({ tone: "high", text: <>Deposit not entered for {oldNoDep.map(dmy).join(", ")}</> });
  if (dep) tasks.push({ tone: "ok", text: <>Deposited {money(dep.amount)} in {dep.lines.length} bank{dep.lines.length > 1 ? "s" : ""}</> });

  const yd = prevWorkDay(d);
  return {
    who: "Head Cashier",
    line: <>Cash hand-over, day close and bank deposit · {dmy(d)}</>,
    stats: [
      { k: "Expected cash", v: sys, fmt: money },
      { k: "Received", v: acc, fmt: money },
      { k: "Counters handed over", v: R.filter((r) => r.h).length, fmt: (n) => `${Math.round(n)} / ${R.length}` },
    ],
    tasks,
    kpis: (
      <>
        <Kpi label="As per system" value={money(sys)} sub={`${R.reduce((a, r) => a + r.n, 0)} challans paid`} icon={<FileText size={16} />} />
        <Kpi tone="navy" label="Cash received" value={money(acc)} sub={`${R.filter((r) => r.h).length} of ${R.length} counters`} icon={<Banknote size={16} />} />
        <Kpi tone="gold" label="Day status" value={shut ? "Closed" : "Open"} sub={shut ? `at ${s.days[d].at}` : `${unpaid} challans still unpaid`} icon={<Lock size={16} />} />
        <Kpi tone="green" label="Bank deposit" value={dep ? money(dep.amount) : "Pending"} sub={dep ? `${dep.lines.length} bank(s)` : "After day close"} icon={<Landmark size={16} />} />
      </>
    ),
    charts: [
      {
        title: "Counters",
        sub: "Cash as per system and hand-over status",
        icon: <Store size={18} />,
        body: <HBars data={R.map((r) => ({ label: CN[r.k], value: r.t, note: r.h ? `received ${money(r.h.counted)}${r.h.var ? ` · diff ${money(r.h.var)}` : ""}` : r.cl ? "awaiting hand-over" : "open" }))} />,
      },
      {
        title: "Cash by hour",
        sub: `Today vs previous working day (${dmy(yd)})`,
        icon: <BarChart3 size={18} />,
        body: <Columns data={HOURS.map((hr) => ({ label: hourLabel(hr), a: sum(paidAt(s, d).filter((x) => hourOf(x.paidTime) === hr)), b: sum(paidAt(s, yd).filter((x) => hourOf(x.paidTime) === hr)) }))} aLabel="Today" bLabel="Previous day" />,
      },
    ],
  };
}

function accountantModel(s: AppState, d: string): Model {
  const all = s.challans.filter((c) => c.date === d);
  const P = all.filter((c) => c.status === "Paid");
  const U = all.filter((c) => c.status === "Unpaid");
  const C = all.filter((c) => c.status === "Cancelled");
  const shut = closedDay(s, d);
  const dep = s.dep[d];
  const days = lastDays(s, d);
  const approved = s.refunds.filter((r) => r.state === "Approved");
  const unposted = Object.keys(s.days).filter((x) => !s.batches.find((b) => b.date === x)?.posted).sort();
  const posted = s.batches.find((b) => b.date === d)?.posted;

  const tasks: Task[] = [];
  if (approved.length) tasks.push({ tone: "high", text: <><b>{approved.length}</b> approved refund{approved.length > 1 ? "s" : ""} to pay ({money(approved.reduce((a, r) => a + r.amt, 0))})</> });
  if (unposted.length) tasks.push({ tone: "mid", text: <>Tally not posted for {unposted.map(dmy).join(", ")}</> });
  if (!shut) tasks.push({ tone: "mid", text: <>{dmy(d)} is still open; reconcile after the Cashier closes the day</> });
  if (posted) tasks.push({ tone: "ok", text: <>{dmy(d)} posted to Tally · {posted.n} vouchers</> });

  return {
    who: "Accounts Branch",
    line: <>Reconciliation, reports and Tally posting · {dmy(d)}</>,
    stats: [
      { k: "Collected", v: sum(P), fmt: money },
      { k: "Deposited", v: dep?.amount ?? 0, fmt: money },
      { k: "Tally", v: 0, text: posted ? "Posted" : shut ? "Pending" : "Day open" },
    ],
    tasks,
    kpis: (
      <>
        <Kpi label="Challans generated" value={all.length} sub={money(sum(all.filter((c) => c.status !== "Cancelled")))} icon={<FileText size={16} />} />
        <Kpi tone="navy" label="Paid" value={P.length} sub={money(sum(P))} icon={<Banknote size={16} />} />
        <Kpi tone="gold" label={shut ? "Not paid (lapsed)" : "Not paid yet"} value={U.length} sub={money(sum(U))} icon={<Clock size={16} />} />
        <Kpi label="Cancelled" value={C.length} sub={money(sum(C))} icon={<Ban size={16} />} />
      </>
    ),
    charts: [
      {
        title: "Collected vs deposited",
        sub: `Last ${days.length} business days`,
        icon: <TrendingUp size={18} />,
        body: <Columns data={days.map((x) => ({ label: shortDate(x), a: sum(paidAt(s, x)), b: s.dep[x]?.amount ?? 0 }))} aLabel="Collected" bLabel="Deposited" />,
      },
      {
        title: "Collection by department",
        sub: dmy(d),
        icon: <PieChart size={18} />,
        body: (() => {
          const data = topShare(P.map((c) => [c.dept, c.amt]));
          return data.length ? <Donut data={data} center={money(sum(P))} sub={`${P.length} receipts`} /> : empty("No payments on this day");
        })(),
      },
    ],
  };
}

function supervisorModel(s: AppState): Model {
  const ex = exceptions(s);
  const high = ex.filter((e) => e.sev === "high");
  const pending = s.refunds.filter((r) => r.state === "Requested");
  const refunded = s.refunds.filter((r) => r.state === "Refunded");
  const days = lastDays(s, s.today);
  const week = s.challans.filter((c) => days.includes(c.date));

  const tasks: Task[] = [];
  if (pending.length) tasks.push({ tone: "high", text: <><b>{pending.length}</b> refund{pending.length > 1 ? "s" : ""} awaiting your approval ({money(pending.reduce((a, r) => a + r.amt, 0))})</> });
  high.slice(0, 3).forEach((e) => tasks.push({ tone: "high", text: <><b>{e.t}</b> · {e.d} · {e.x}</> }));
  if (ex.length > high.length) tasks.push({ tone: "mid", text: <>{ex.length - high.length} other exception{ex.length - high.length > 1 ? "s" : ""} to review</> });

  return {
    who: "Finance Officer",
    line: <>Approvals, exceptions and masters · {dmy(s.today)}</>,
    stats: [
      { k: "Awaiting approval", v: pending.reduce((a, r) => a + r.amt, 0), fmt: money },
      { k: "High-priority exceptions", v: high.length },
      { k: "Collected this week", v: sum(week.filter((c) => c.status === "Paid")), fmt: money },
    ],
    tasks,
    kpis: (
      <>
        <Kpi tone="gold" label="Awaiting approval" value={pending.length} sub={money(pending.reduce((a, r) => a + r.amt, 0))} icon={<ClipboardList size={16} />} />
        <Kpi tone="navy" label="Approved, unpaid" value={s.refunds.filter((r) => r.state === "Approved").length} sub="With Accountant" icon={<Wallet size={16} />} />
        <Kpi tone="green" label="Refunded" value={refunded.length} sub={money(refunded.reduce((a, r) => a + r.amt, 0))} icon={<CheckCircle2 size={16} />} />
        <Kpi label="Open exceptions" value={ex.length} sub={`${high.length} high priority`} icon={<AlertTriangle size={16} />} />
      </>
    ),
    charts: [
      {
        title: "Collected vs cancelled",
        sub: `Last ${days.length} business days, all departments`,
        icon: <BarChart3 size={18} />,
        body: <Columns data={days.map((x) => { const l = s.challans.filter((c) => c.date === x); return { label: shortDate(x), a: sum(l.filter((c) => c.status === "Paid")), b: sum(l.filter((c) => c.status === "Cancelled")) }; })} aLabel="Collected" bLabel="Cancelled" />,
      },
      {
        title: "Collection by department",
        sub: "This week",
        icon: <PieChart size={18} />,
        body: (() => {
          const data = topShare(week.filter((c) => c.status === "Paid").map((c) => [c.dept, c.amt]));
          return data.length ? <Donut data={data} center={money(data.reduce((a, x) => a + x.value, 0))} sub="this week" /> : empty("No payments this week");
        })(),
      },
    ],
  };
}

/* ---------------- component ---------------- */
const TASK_DOT = { high: "bg-[#ff3b30]", mid: "bg-[#ff9f0a]", ok: "bg-[#34c759]" } as const;
const HIDE_KEY = "ghadc_desk_dash_hidden";

/**
 * Overview band at the top of each desk: greeting, headline figures, what needs attention, KPIs and two charts.
 * `dept` is used by the Department desk, `counter` by the Teller desk, `date` by the Accountant desk.
 */
export function DeskDashboard({ role, dept, counter, date }: { role: RoleKey; dept?: string; counter?: string; date?: string }) {
  const { s } = useApp();
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    try { setHidden((JSON.parse(localStorage.getItem(HIDE_KEY) || "[]") as string[]).includes(role)); } catch {} // eslint-disable-line react-hooks/set-state-in-effect
  }, [role]);

  const toggle = () => {
    const next = !hidden;
    setHidden(next);
    try {
      const l = new Set(JSON.parse(localStorage.getItem(HIDE_KEY) || "[]") as string[]);
      if (next) l.add(role); else l.delete(role);
      localStorage.setItem(HIDE_KEY, JSON.stringify([...l]));
    } catch {}
  };

  const m =
    role === "department" ? departmentModel(s, dept ?? "Taxation Department")
    : role === "teller" ? tellerModel(s, counter ?? "C1")
    : role === "cashier" ? cashierModel(s)
    : role === "accountant" ? accountantModel(s, date ?? s.today)
    : supervisorModel(s);
  const label = ROLES.find((r) => r.key === role)!.label;

  return (
    <section aria-label={`${label} dashboard`} className="mb-6">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-slate-500">{label} dashboard</h2>
        <button type="button" onClick={toggle} aria-expanded={!hidden} className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full px-3 text-[13px] font-medium text-navy-600 transition-colors hover:bg-navy-50">
          {hidden ? "Show" : "Hide"} <ChevronDown size={15} className={cx("transition-transform duration-200", !hidden && "rotate-180")} />
        </button>
      </div>

      {!hidden && (
        <div className="space-y-4">
          <Reveal className="grid gap-6 rounded-[22px] bg-white p-6 sm:p-8 lg:grid-cols-[1.35fr_1fr]">
            <div className="min-w-0">
              <p className="text-[14px] font-semibold text-[#bf4800]">{greeting()}</p>
              <h3 className="mt-1 text-[26px] font-semibold leading-tight tracking-[-0.025em] text-slate-900 sm:text-[32px]">{m.who}</h3>
              <p className="mt-1 text-[14px] text-slate-500">{m.line}</p>
              <dl className="mt-6 grid grid-cols-3 gap-4 border-t border-slate-200 pt-5">
                {m.stats.map((x) => (
                  <div key={x.k} className="min-w-0">
                    <dt className="truncate text-[12px] text-slate-500">{x.k}</dt>
                    <dd className="num mt-1 truncate text-[19px] font-semibold tracking-[-0.02em] text-slate-900 sm:text-[22px]">
                      {x.text ?? <CountUp value={x.v} format={x.fmt} />}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="min-w-0 rounded-[18px] bg-slate-50 p-5">
              <h4 className="mb-3 text-[13px] font-semibold text-slate-900">Needs your attention</h4>
              {m.tasks.length ? (
                <ul className="space-y-2.5">
                  {m.tasks.map((t, i) => (
                    <li key={i} className="flex gap-2.5 text-[13.5px] leading-snug text-slate-700">
                      <i className={cx("mt-1.5 h-2 w-2 shrink-0 rounded-full", TASK_DOT[t.tone])} />
                      <span className="min-w-0 break-words">{t.text}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="flex items-center gap-2 text-[13.5px] text-slate-600"><CheckCircle2 size={16} className="text-[#34c759]" /> All clear. Nothing pending.</p>
              )}
            </div>
          </Reveal>

          <DeskActions role={role} dept={dept} counter={counter} date={date} />

          <Reveal delay={60} className="grid grid-cols-2 gap-3 lg:grid-cols-4">{m.kpis}</Reveal>

          <div className="grid gap-4 lg:grid-cols-2">
            {m.charts.map((c, i) => (
              <ChartCard key={c.title} delay={120 + i * 80} title={c.title} sub={c.sub} icon={c.icon}>{c.body}</ChartCard>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

/* ---------------- "What you can do here": one tile per desk screen ---------------- */
function hints(s: AppState, role: RoleKey, opt: { dept?: string; counter?: string; date?: string }): Record<string, string> {
  const d = s.today;
  const today = s.challans.filter((c) => c.date === d);
  if (role === "department") {
    const mine = today.filter((c) => c.dept === opt.dept);
    return {
      new: closedDay(s, d) ? "Day closed" : "Open today",
      register: `${mine.length} today`,
      refunds: `${s.refunds.filter((r) => r.dept === opt.dept && r.state === "Requested").length} pending`,
      verify: "QR or number",
    };
  }
  if (role === "teller") {
    const l = paidAt(s, d, opt.counter ?? "C1");
    return { receive: `${today.filter((c) => payable(s, c)).length} waiting`, received: `${l.length} · ${money(sum(l))}` };
  }
  if (role === "cashier") {
    const toRecv = COUNTERS.filter((k) => ctr(s, d, k).closed && !s.hand[d + "|" + k]).length;
    return { counters: toRecv ? `${toRecv} to receive` : `${COUNTERS.filter((k) => s.hand[d + "|" + k]).length}/${COUNTERS.length} received`, deposit: s.dep[d] ? "Recorded" : closedDay(s, d) ? "Due now" : "After day close", report: dmy(d) };
  }
  if (role === "accountant") {
    const unposted = Object.keys(s.days).filter((x) => !s.batches.find((b) => b.date === x)?.posted).length;
    return { reconcile: dmy(opt.date ?? d), reports: "Excel ready", refunds: `${s.refunds.filter((r) => r.state === "Approved").length} to pay`, tally: unposted ? `${unposted} day${unposted > 1 ? "s" : ""} not posted` : "Up to date" };
  }
  const ex = exceptions(s);
  return { approvals: `${s.refunds.filter((r) => r.state === "Requested").length} pending`, exceptions: `${ex.length} open`, services: "Masters", officers: "Masters", log: `${s.audit.length} entries` };
}

export function DeskActions({ role, dept, counter, date }: { role: RoleKey; dept?: string; counter?: string; date?: string }) {
  const { s } = useApp();
  const h = hints(s, role, { dept, counter, date });
  const items = DESK_MENU[role].filter((m) => m.id !== "dashboard");
  return (
    <section aria-label="What you can do here" className="pt-2 pb-1">
      <h2 className="mb-3 text-[13px] font-semibold uppercase tracking-[0.08em] text-slate-500">What you can do here</h2>
      <div className={cx("grid gap-3 sm:grid-cols-2", items.length > 3 ? "xl:grid-cols-4" : items.length === 3 ? "xl:grid-cols-3" : "")}>
        {items.map((m, i) => {
          const I = m.icon;
          return (
            <Reveal key={m.id} delay={i * 50}>
              <button
                type="button"
                onClick={() => setDeskView(role, m.id)}
                className="group flex h-full w-full cursor-pointer flex-col rounded-[18px] border border-black/[.06] bg-white p-5 text-left transition-[border-color,transform] duration-200 hover:border-brand-600/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 active:scale-[0.985]"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-navy-50 text-navy-600 transition-colors group-hover:bg-brand-700 group-hover:text-white"><I size={18} /></span>
                  {h[m.id] && <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11.5px] font-semibold text-slate-600">{h[m.id]}</span>}
                </div>
                <div className="mt-4 text-[15.5px] font-semibold tracking-[-0.015em] text-slate-900">{m.label}</div>
                <p className="mt-1 flex-1 text-[13px] leading-snug text-slate-500">{m.desc}</p>
                <span className="mt-3 inline-flex items-center gap-1 text-[13px] font-medium text-navy-600">
                  Open <ArrowRight size={14} className="transition-transform duration-200 group-hover:translate-x-0.5" />
                </span>
              </button>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}
