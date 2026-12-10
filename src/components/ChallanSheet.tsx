"use client";

import { QRCodeSVG } from "qrcode.react";
import { dmy, inr, words } from "@/lib/format";
import { CN } from "@/lib/masters";
import type { Challan } from "@/lib/types";
import { cx } from "./ui";

export function OrgHead({ title, sub }: { title: string; sub?: React.ReactNode }) {
  return (
    <div className="mb-3">
      <div className="text-[13px] font-bold uppercase leading-tight tracking-wide text-navy-800">Garo Hills Autonomous District Council, Tura</div>
      <div className="text-lg font-bold text-ink">{title}</div>
      {sub && <div className="text-[13px] text-slate-500">{sub}</div>}
    </div>
  );
}

/** Wrapper used for anything that gets printed. */
export function PrintSheet({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cx("print-area mx-auto max-w-[794px] border border-slate-300 bg-white p-5", className)}>{children}</div>;
}

function Copy({ c, n, label, dup }: { c: Challan; n: number; label: string; dup?: boolean }) {
  const paid = c.status === "Paid";
  const rows: [string, React.ReactNode][] = [
    ["Challan No.", <b key="n">{c.no}</b>],
    ["Date", `${dmy(c.date)} ${c.time}`],
    ["Department", c.dept],
    ["Valid till", `Same day · ${dmy(c.date)}`],
    ["Assessing Officer", c.officer.id],
    ["District", c.district],
    ["Name of payer", <span key="p">{c.payer}{c.mobile && <><br />{c.mobile}</>}</span>],
    ["Particulars", c.part || "—"],
  ];
  return (
    <div className="relative overflow-hidden border border-navy-200 break-inside-avoid">
      <div className="flex justify-between bg-brand-800 px-3.5 py-1.5 text-[10.5px] font-bold tracking-[0.25em] text-white">
        <span>COPY {n} · {label}</span>
        <span>{dup ? "DUPLICATE" : ""}</span>
      </div>
      <div className="grid grid-cols-[1fr_112px] gap-4 px-4 pt-3">
        <div className="min-w-0">
          <div className="text-[12.5px] font-bold leading-tight text-navy-800">GARO HILLS AUTONOMOUS DISTRICT COUNCIL, TURA</div>
          <div className="mb-2 mt-0.5 text-lg font-bold">CHALLAN</div>
          <div className="grid grid-cols-[110px_1fr_92px_1fr] border-t border-slate-100 text-[12px] max-sm:grid-cols-[100px_1fr]">
            {rows.map(([k, v], i) => (
              <div key={i} className="contents">
                <div className="border-b border-slate-100 py-1 pr-2 text-slate-500">{k}</div>
                <div className="border-b border-slate-100 py-1 pr-2">{v}</div>
              </div>
            ))}
          </div>
          <table className="mt-2 w-full border-collapse text-[12px]">
            <thead>
              <tr className="bg-navy-50 text-left text-[11px] text-slate-700">
                <th className="px-1.5 py-1 font-semibold">#</th>
                <th className="px-1.5 py-1 font-semibold">Description</th>
                <th className="px-1.5 py-1 font-semibold">Head of Account</th>
                <th className="px-1.5 py-1 font-semibold">Year</th>
                <th className="px-1.5 py-1 text-right font-semibold">Amount (₹)</th>
              </tr>
            </thead>
            <tbody>
              {c.items.map((x, i) => (
                <tr key={i} className="border-b border-slate-100">
                  <td className="px-1.5 py-1">{i + 1}</td>
                  <td className="px-1.5 py-1">{x.name}</td>
                  <td className="px-1.5 py-1">{x.hoa}</td>
                  <td className="px-1.5 py-1">{x.year}</td>
                  <td className="num px-1.5 py-1 text-right">{inr(x.amt)}</td>
                </tr>
              ))}
              <tr className="border-t border-navy-200 font-bold">
                <td className="px-1.5 py-1" colSpan={4}>Total</td>
                <td className="num px-1.5 py-1 text-right">{inr(c.amt)}</td>
              </tr>
            </tbody>
          </table>
          <div className="mt-1.5 text-[12.5px] italic">{words(c.amt)}</div>
        </div>
        <div className="text-center text-[10px] text-slate-500">
          <QRCodeSVG value={c.no} size={108} level="M" className="mx-auto mb-1 block" />
          Scan at cash counter
        </div>
      </div>
      <div className="flex flex-wrap justify-between gap-3 px-4 pb-3 pt-2 text-[11px] text-slate-600">
        <div className="self-end">
          Pay in cash at GHADC cash counter, Tura on <b>{dmy(c.date)}</b>.<br />
          This challan lapses if not paid the same day.
        </div>
        <div className="min-w-[200px] border border-dashed border-slate-400 px-2.5 py-1.5 leading-relaxed">
          Assessing Officer ({c.officer.id})<br />Signature &amp; seal: ____________
        </div>
        <div className="min-w-[240px] border border-dashed border-slate-400 px-2.5 py-1.5 leading-relaxed">
          Paid at counter: {paid ? `${CN[c.counter!]} · ${c.paidTime}` : "________________"}
          <br />Teller&apos;s signature &amp; seal: ___________
        </div>
      </div>
      {paid && (
        <div className="absolute bottom-16 right-8 rotate-[-7deg] border-[3px] border-emerald-700 bg-white/90 px-3.5 py-1 text-center text-sm font-bold leading-tight text-emerald-700">
          PAID
          <br />
          <span className="text-[11px]">{dmy(c.date)} · {c.txn}</span>
        </div>
      )}
      {c.status === "Cancelled" && (
        <div className="absolute bottom-16 right-8 rotate-[-7deg] border-[3px] border-red-700 bg-white/90 px-3.5 py-1 text-sm font-bold text-red-700">CANCELLED</div>
      )}
      {dup && (
        <div className="pointer-events-none absolute left-[30%] top-[40%] rotate-[-12deg] text-4xl font-bold tracking-[0.2em] text-red-700/15">DUPLICATE</div>
      )}
    </div>
  );
}

export function ChallanSheet({ c, dup }: { c: Challan; dup?: boolean }) {
  return (
    <PrintSheet className="p-4">
      <Copy c={c} n={1} label="CASH COUNTER" dup={dup} />
      <div className="relative my-4 border-t border-dashed border-slate-400">
        <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-white px-2 text-[10px] text-slate-400">cut here</span>
      </div>
      <Copy c={c} n={2} label="PAYER" dup={dup} />
    </PrintSheet>
  );
}
