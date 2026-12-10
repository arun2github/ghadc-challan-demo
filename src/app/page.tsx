"use client";

import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  BarChart3,
  CheckCircle2,
  Clock3,
  FileText,
  PieChart,
  ShieldCheck,
  Store,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { dmy, inr, prevWorkDay } from "@/lib/format";
import { COUNTERS, CN } from "@/lib/masters";
import { ctr, displayStatus, paidAt, sum } from "@/lib/sel";
import { Badge, Card, Kpi, Table, cx, td, tdR, th, thR, trHover } from "@/components/ui";
import { Columns, CountUp, Donut, HBars, Reveal } from "@/components/viz";

const money = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

/* ---------- Hero illustration: a challan being scanned and stamped PAID ---------- */
function QR() {
  const cells: [number, number][] = [];
  for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) if ((x * 7 + y * 13 + x * y) % 3 === 0) cells.push([x, y]);
  const finder = (x: number, y: number) => (
    <g key={`f${x}-${y}`}>
      <rect x={x} y={y} width="3" height="3" fill="none" stroke="#1b2f57" strokeWidth=".7" />
      <rect x={x + 1} y={y + 1} width="1" height="1" fill="#1b2f57" />
    </g>
  );
  return (
    <svg viewBox="-0.5 -0.5 10 10" className="h-full w-full" aria-hidden>
      {cells
        .filter(([x, y]) => !((x < 3 && y < 3) || (x > 5 && y < 3) || (x < 3 && y > 5)))
        .map(([x, y]) => (
          <rect key={`${x}-${y}`} x={x} y={y} width=".9" height=".9" fill="#1b2f57" />
        ))}
      {finder(0, 0)}
      {finder(6, 0)}
      {finder(0, 6)}
    </svg>
  );
}

function HeroArt() {
  return (
    <div className="relative mx-auto h-[300px] w-full max-w-[380px]" aria-hidden>

      {/* counter card (back) */}
      <div className="anim-float absolute right-0 top-4 w-44 rounded-[18px] bg-slate-50 p-3" style={{ "--rot": "6deg", animationDelay: "-2s" } as React.CSSProperties}>
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
          <Store size={14} className="text-navy-600" /> Cash Counter 1
        </div>
        <div className="relative mt-3 flex h-16 items-end justify-center overflow-hidden rounded-lg bg-white pb-2">
          {[0, 0.8, 1.6].map((dl, i) => (
            <span key={dl} className="anim-coin absolute top-1 h-4 w-4 rounded-full border border-amber-200 bg-gold-500 text-center text-[9px] font-bold leading-[14px] text-navy-900" style={{ animationDelay: `${dl}s`, left: `${28 + i * 18}%` }}>
              ₹
            </span>
          ))}
          <div className="h-3 w-24 rounded bg-slate-200" />
        </div>
        <div className="mt-2 flex justify-between text-[11px] text-slate-500">
          <span>Cash only</span>
          <span className="font-semibold text-emerald-600">Open</span>
        </div>
      </div>

      {/* challan card (front) */}
      <div className="anim-float absolute left-0 top-12 w-60 rounded-[18px] bg-white p-4 text-slate-900 shadow-[3px_5px_30px_0_rgba(0,0,0,.22)]" style={{ "--rot": "-4deg" } as React.CSSProperties}>
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[9px] font-semibold uppercase tracking-widest text-slate-400">GHADC · Tura</div>
            <div className="text-sm font-bold">e-Challan</div>
          </div>
          <span className="rounded-full bg-navy-50 px-2 py-0.5 text-[9px] font-semibold text-navy-600">Copy 2 · Payer</span>
        </div>
        <div className="mt-3 flex gap-3">
          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-md border border-slate-200 p-1">
            <QR />
            <div className="anim-scan absolute inset-x-0 top-1 h-0.5 bg-emerald-400 shadow-[0_0_8px_2px_rgba(52,211,153,.7)]" />
          </div>
          <div className="flex-1 space-y-1.5 pt-1">
            <div className="h-1.5 w-full rounded bg-slate-200" />
            <div className="h-1.5 w-4/5 rounded bg-slate-200" />
            <div className="h-1.5 w-3/5 rounded bg-slate-200" />
            <div className="h-1.5 w-2/3 rounded bg-slate-100" />
          </div>
        </div>
        <div className="mt-3 flex items-end justify-between border-t border-dashed border-slate-200 pt-2">
          <span className="text-[10px] text-slate-500">GHADC/26-27/000135</span>
          <span className="num text-base font-bold">₹1,800</span>
        </div>
        <span className="anim-stamp absolute right-3 top-16 rounded-md border-[3px] border-emerald-600 bg-white/70 px-2 py-0.5 text-lg font-black tracking-widest text-emerald-600">PAID</span>
      </div>

      {/* tally chip */}
      <div className="anim-float absolute bottom-4 right-4 flex items-center gap-2 rounded-full bg-white px-3 py-2 text-xs font-semibold text-navy-800 shadow-lg ring-1 ring-navy-100" style={{ animationDelay: "-4s" }}>
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
          <CheckCircle2 size={14} />
        </span>
        Posted to Tally
      </div>
    </div>
  );
}

function ChartCard({ title, sub, icon, children, delay }: { title: string; sub: string; icon: React.ReactNode; children: React.ReactNode; delay: number }) {
  return (
    <Reveal delay={delay} className="rounded-[18px] border border-black/[.06] bg-white p-5">
      <div className="mb-4 flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-navy-700">{icon}</span>
        <div>
          <h3 className="font-semibold tracking-[-0.02em] text-slate-900">{title}</h3>
          <p className="text-xs text-slate-500">{sub}</p>
        </div>
      </div>
      {children}
    </Reveal>
  );
}

export default function Home() {
  const { s } = useApp();
  const d = s.today;
  const yd = prevWorkDay(d);
  const today = s.challans.filter((c) => c.date === d);
  const paid = today.filter((c) => c.status === "Paid");
  const unpaid = today.filter((c) => c.status === "Unpaid").length;
  const pendingRf = s.refunds.filter((r) => r.state === "Requested").length;
  const closed = COUNTERS.filter((k) => ctr(s, d, k).closed).length;

  /* chart data */
  const hours = [9, 10, 11, 12, 13, 14, 15, 16, 17];
  const byHour = (date: string, h: number) => sum(paidAt(s, date).filter((c) => Number((c.paidTime || "0").slice(0, 2)) === h));
  const hourData = hours.map((h) => ({ label: `${h > 12 ? h - 12 : h}${h >= 12 ? "pm" : "am"}`, a: byHour(d, h), b: byHour(yd, h) }));

  const deptMap = new Map<string, number>();
  paid.forEach((c) => deptMap.set(c.dept, (deptMap.get(c.dept) || 0) + c.amt));
  const deptSorted = [...deptMap.entries()].sort((a, b) => b[1] - a[1]);
  const deptData = deptSorted.slice(0, 4).map(([label, value]) => ({ label: label.replace(" Department", ""), value }));
  const rest = deptSorted.slice(4).reduce((a, [, v]) => a + v, 0);
  if (rest) deptData.push({ label: "Others", value: rest });

  const recent = [...today].sort((a, b) => b.time.localeCompare(a.time)).slice(0, 6);

  const counterData = COUNTERS.map((k) => {
    const l = paidAt(s, d, k);
    const cl = ctr(s, d, k).closed;
    return {
      label: CN[k],
      value: sum(l),
      note: (
        <span className="inline-flex items-center gap-1.5">
          {l.length} receipts
          <span className={cx("rounded-full px-1.5 py-px text-[10px] font-semibold", cl ? "bg-slate-100 text-slate-600" : "bg-emerald-50 text-emerald-700")}>{cl ? "Closed" : "Open"}</span>
        </span>
      ),
    };
  });

  return (
    <div className="space-y-6">
      {/* ================= Hero ================= */}
      <section className="relative overflow-hidden rounded-[22px] bg-white text-slate-900">

        <div className="relative grid items-center gap-8 px-6 py-10 sm:px-12 sm:py-14 lg:grid-cols-[1.25fr_1fr]">
          <div className="reveal is-in">
            <span className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#bf4800]">
              <span className="anim-pulse h-1.5 w-1.5 rounded-full bg-[#ff9f0a]" /> e-Challan System
            </span>
            <h1 className="mt-3 text-[32px] font-semibold leading-[1.08] tracking-[-0.028em] sm:text-[48px]">
              Departmental fee collection for{" "}
              <span className="text-slate-500">Garo Hills Autonomous District Council</span>
            </h1>
            <p className="mt-5 max-w-xl text-[17px] leading-[1.47] tracking-[-0.022em] text-slate-600">
              Challans are generated by departments and <b className="font-semibold text-slate-900">paid in cash only at the GHADC cash counters, Tura office</b>. Every rupee is tracked from counter
              to cashier to bank to Tally.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/department"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-700 px-6 text-[15px] font-medium text-white transition-[transform,background-color] duration-200 hover:bg-brand-600 active:scale-[0.96]"
              >
                Generate a challan <ArrowRight size={16} />
              </Link>
              <Link
                href="/verify"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-navy-50 px-6 text-[15px] font-medium text-navy-600 transition-[transform,background-color] duration-200 hover:bg-navy-100 active:scale-[0.96]"
              >
                Verify a challan
              </Link>
            </div>
            <dl className="mt-9 grid max-w-md grid-cols-3 gap-4 border-t border-slate-200 pt-5">
              {[
                { k: "Collected today", v: <CountUp value={sum(paid)} format={money} /> },
                { k: "Receipts", v: <CountUp value={paid.length} /> },
                { k: "Counters", v: `${COUNTERS.length - closed} open` },
              ].map((x) => (
                <div key={x.k}>
                  <dt className="text-[12px] text-slate-500">{x.k}</dt>
                  <dd className="num mt-1 text-[21px] font-semibold tracking-[-0.02em] text-slate-900">{x.v}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="hidden sm:block">
            <HeroArt />
          </div>
        </div>
      </section>

      {/* ================= KPIs ================= */}
      <div>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Today at a glance · {dmy(d)}</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Reveal delay={0}>
            <Kpi label="Challans generated" value={<CountUp value={today.length} />} sub={`₹${inr(sum(today.filter((c) => c.status !== "Cancelled")))}`} icon={<FileText size={16} />} />
          </Reveal>
          <Reveal delay={80}>
            <Kpi tone="navy" label="Paid at counters" value={<CountUp value={paid.length} />} sub={`₹${inr(sum(paid))}`} icon={<Banknote size={16} />} />
          </Reveal>
          <Reveal delay={160}>
            <Kpi tone="gold" label="Awaiting payment" value={<CountUp value={unpaid} />} sub="Lapse at day close" icon={<Clock3 size={16} />} />
          </Reveal>
          <Reveal delay={240}>
            <Kpi tone="green" label="Refunds to approve" value={<CountUp value={pendingRf} />} sub="Supervisor queue" icon={<ShieldCheck size={16} />} />
          </Reveal>
        </div>
      </div>

      {/* ================= Charts ================= */}
      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard delay={0} title="Collection by hour" sub={`Today vs previous working day (${dmy(yd)})`} icon={<BarChart3 size={18} />}>
          <Columns data={hourData} aLabel="Today" bLabel="Previous day" />
        </ChartCard>
        <ChartCard delay={100} title="Department share" sub="Cash collected today, by department" icon={<PieChart size={18} />}>
          {deptData.length ? (
            <Donut data={deptData} center={money(sum(paid))} sub={`${paid.length} receipts`} />
          ) : (
            <p className="py-10 text-center text-sm text-slate-500">No payments yet today</p>
          )}
        </ChartCard>
        <ChartCard delay={200} title="Counter performance" sub="Cash received at each counter today" icon={<Store size={18} />}>
          <HBars data={counterData} />
        </ChartCard>
      </div>

      {/* ================= Recent + activity ================= */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Reveal className="lg:col-span-2">
          <Card
            title="Recent challans"
            actions={
              <Link href="/accountant" className="inline-flex items-center gap-1 text-[13px] font-semibold text-navy-600 hover:text-navy-800">
                View register <ArrowRight size={14} />
              </Link>
            }
            bodyClass="p-0"
          >
            <Table className="rounded-none! border-0!">
              <thead>
                <tr>
                  <th className={th}>Challan no.</th>
                  <th className={th}>Payer</th>
                  <th className={th}>Department</th>
                  <th className={thR}>Amount (₹)</th>
                  <th className={th}>Status</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((c) => (
                  <tr key={c.no} className={trHover}>
                    <td className={td}>
                      <div className="font-semibold text-slate-900">{c.no.split("/").pop()}</div>
                      <div className="text-xs text-slate-500">{c.time}</div>
                    </td>
                    <td className={td}>{c.payer}</td>
                    <td className={td}>{c.dept.replace(" Department", "")}</td>
                    <td className={tdR}>{inr(c.amt)}</td>
                    <td className={td}>
                      <Badge s={displayStatus(s, c)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Card>
        </Reveal>
        <Reveal delay={100}>
          <Card title="Activity" bodyClass="px-6 py-5">
            <ol className="relative space-y-5 before:absolute before:bottom-2 before:left-[15px] before:top-2 before:w-px before:bg-slate-200">
              {s.audit.slice(0, 6).map((a, i) => (
                <li key={i} className="relative flex gap-3">
                  <span className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy-50 text-[11px] font-bold text-navy-700 ring-4 ring-white">
                    {a.user.split(" ").map((w) => w[0]).join("").slice(0, 2)}
                  </span>
                  <div className="min-w-0 pt-0.5">
                    <div className="text-[13px] font-semibold text-slate-900">{a.action}</div>
                    <div className="truncate text-xs text-slate-500">
                      {a.user} · {a.ts}
                      {a.ref && <> · {a.ref}</>}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        </Reveal>
      </div>

    </div>
  );
}
