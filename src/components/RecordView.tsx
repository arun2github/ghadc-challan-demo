"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { ArrowLeft, ChevronRight, X } from "lucide-react";
import { useApp } from "@/lib/store";
import { dmy, inr, words } from "@/lib/format";
import { CN } from "@/lib/masters";
import { displayStatus, findChallan } from "@/lib/sel";
import { Badge, cx, trHover } from "./ui";

/* ---------------- what can be opened ---------------- */
export type Rec =
  | { kind: "challan"; no: string }
  | { kind: "refund"; id: string }
  | { kind: "info"; eyebrow: string; title: string; badge?: string; rows: [React.ReactNode, React.ReactNode][]; challans?: string[] };

type Ctx = { open: (r: Rec) => void };
const RecordCtx = createContext<Ctx>({ open: () => {} });

/**
 * Props for a table row that opens its record when tapped (or Enter/Space when focused).
 * Taps on buttons, links and inputs inside the row keep doing their own thing.
 */
export function useRecord() {
  const { open } = useContext(RecordCtx);
  return useCallback(
    (r: Rec, label?: string) => ({
      tabIndex: 0,
      "aria-label": label ? `View details: ${label}` : "View details",
      className: cx(trHover, "cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600"),
      onClick: (e: React.MouseEvent) => {
        if ((e.target as HTMLElement).closest("button, a, input, select, textarea, label")) return;
        open(r);
      },
      onKeyDown: (e: React.KeyboardEvent) => {
        if (e.target !== e.currentTarget || (e.key !== "Enter" && e.key !== " ")) return;
        e.preventDefault();
        open(r);
      },
    }),
    [open],
  );
}

/* ---------------- panel ---------------- */
export function RecordProvider({ children }: { children: React.ReactNode }) {
  const [stack, setStack] = useState<Rec[]>([]);
  const open = useCallback((r: Rec) => setStack([r]), []);
  const push = useCallback((r: Rec) => setStack((s) => [...s, r]), []);
  const back = () => setStack((s) => s.slice(0, -1));
  const close = useCallback(() => setStack([]), []);
  const cur = stack[stack.length - 1];

  return (
    <RecordCtx.Provider value={{ open }}>
      {children}
      {cur && <Panel rec={cur} canBack={stack.length > 1} onBack={back} onClose={close} push={push} />}
    </RecordCtx.Provider>
  );
}

function Panel({ rec, canBack, onBack, onClose, push }: { rec: Rec; canBack: boolean; onBack: () => void; onClose: () => void; push: (r: Rec) => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center p-0 sm:items-center sm:p-6 print:hidden">
      <button type="button" aria-label="Close details" className="absolute inset-0 cursor-default bg-slate-900/40 backdrop-blur-[3px]" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label="Record details" className="modal-in relative flex max-h-[94vh] w-full max-w-[1040px] flex-col overflow-hidden rounded-t-[22px] border border-black/[.06] bg-white shadow-[0_30px_80px_-20px_rgba(0,0,0,.45)] sm:max-h-[92vh] sm:rounded-[22px]">
        <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-3">
          {canBack && (
            <button type="button" onClick={onBack} aria-label="Back" className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-slate-600 hover:bg-slate-100">
              <ArrowLeft size={18} />
            </button>
          )}
          <span className="flex-1 text-[13px] font-semibold uppercase tracking-[0.08em] text-slate-500">Details</span>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close" className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-slate-600 hover:bg-slate-100">
            <X size={18} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5 sm:px-8">
          {rec.kind === "challan" && <ChallanView no={rec.no} push={push} />}
          {rec.kind === "refund" && <RefundView id={rec.id} push={push} />}
          {rec.kind === "info" && <InfoView rec={rec} push={push} />}
        </div>
      </div>
    </div>
  );
}

/* ---------------- building blocks ---------------- */
function Head({ eyebrow, title, badge, amount }: { eyebrow: string; title: React.ReactNode; badge?: string; amount?: number }) {
  return (
    <div className="mb-4">
      <div className="text-[12.5px] font-medium text-slate-500">{eyebrow}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2">
        <h2 className="break-all text-[20px] font-semibold tracking-[-0.02em] text-slate-900">{title}</h2>
        {badge && <Badge s={badge} />}
      </div>
      {amount !== undefined && (
        <>
          <div className="num mt-3 text-[30px] font-semibold leading-none tracking-[-0.02em] text-slate-900">₹{inr(amount)}</div>
          <div className="mt-1 text-[12.5px] text-slate-500">{words(amount)}</div>
        </>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-4 last:mb-0">
      <h3 className="mb-2 text-[12px] font-semibold uppercase tracking-[0.08em] text-slate-500">{title}</h3>
      {children}
    </section>
  );
}

function Rows({ rows }: { rows: [React.ReactNode, React.ReactNode][] }) {
  return (
    <dl className="divide-y divide-slate-100 rounded-[14px] bg-slate-50 px-4">
      {rows.map(([k, v], i) => (
        <div key={i} className="flex justify-between gap-4 py-2 text-[13.5px]">
          <dt className="shrink-0 text-slate-500">{k}</dt>
          <dd className="min-w-0 break-words text-right font-medium text-slate-900">{v ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

function LinkRow({ onClick, children, right }: { onClick: () => void; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="flex w-full cursor-pointer items-center gap-3 rounded-[12px] px-3 py-2.5 text-left text-[13.5px] transition-colors hover:bg-navy-50">
      <span className="min-w-0 flex-1">{children}</span>
      {right}
      <ChevronRight size={16} className="shrink-0 text-slate-400" />
    </button>
  );
}

type Step = { t: React.ReactNode; d: React.ReactNode; tone: "ok" | "bad" | "info" };
function Timeline({ items }: { items: Step[] }) {
  const dot = { ok: "bg-[#34c759]", bad: "bg-[#ff3b30]", info: "bg-brand-600" } as const;
  return (
    <ol className="relative ml-1.5 space-y-4 border-l border-slate-200 pl-5">
      {items.map((x, i) => (
        <li key={i} className="relative">
          <span className={cx("absolute -left-[25px] top-1 h-2.5 w-2.5 rounded-full ring-4 ring-white", dot[x.tone])} />
          <div className="text-[13.5px] font-medium text-slate-900">{x.t}</div>
          <div className="text-[12.5px] text-slate-500">{x.d}</div>
        </li>
      ))}
    </ol>
  );
}

/* ---------------- views ---------------- */
function ChallanView({ no, push }: { no: string; push: (r: Rec) => void }) {
  const { s } = useApp();
  const c = findChallan(s, no);
  if (!c) return <p className="text-sm text-slate-500">Challan {no} not found.</p>;
  const st = displayStatus(s, c);
  const refunds = s.refunds.filter((r) => r.no === c.no);
  const tl: Step[] = [{ t: "Challan issued", d: `${dmy(c.date)} ${c.time} · ${c.officer.id} ${c.officer.name}`, tone: "info" }];
  if (c.reprints) tl.push({ t: `Reprinted ${c.reprints}×`, d: "Duplicate copy printed by the department", tone: "info" });
  if (c.status === "Paid") tl.push({ t: `Paid in cash at ${CN[c.counter!]}`, d: `${dmy(c.date)} ${c.paidTime} · Txn ${c.txn}`, tone: "ok" });
  if (c.status === "Cancelled" && c.cancel) tl.push({ t: "Cancelled", d: `${c.cancel.at} · ${c.cancel.reason} · ${c.cancel.rm} · by ${c.cancel.by.id}`, tone: "bad" });
  if (st === "Lapsed") tl.push({ t: "Lapsed", d: "Not paid before the day closed", tone: "bad" });
  refunds.forEach((r) => tl.push({ t: `Refund ${r.state.toLowerCase()} · ₹${inr(r.amt)}`, d: `${r.id} · ${r.reason}`, tone: r.state === "Rejected" ? "bad" : "info" }));
  const pay: [React.ReactNode, React.ReactNode][] = [["Counter", CN[c.counter!]], ["Paid at", `${dmy(c.date)} ${c.paidTime}`], ["Txn ref.", c.txn]];
  if (c.tendered) pay.push(["Cash tendered", `₹${inr(c.tendered)}`], ["Change returned", `₹${inr(c.tendered - c.amt)}`]);

  return (
    <>
      <div className="grid gap-x-8 lg:grid-cols-2">
      <div>
      <Head eyebrow={`Challan · ${c.dept}`} title={c.no} badge={st} amount={c.amt} />
      <Section title="Payer">
        <Rows rows={[["Name", c.payer], ["Mobile", c.mobile || "—"], ["District", c.district], ["Particulars", c.part || "—"]]} />
      </Section>
      <Section title="Issued by">
        <Rows rows={[["Officer", `${c.officer.name} · ${c.officer.id}`], ["Issued", `${dmy(c.date)} ${c.time}`]]} />
      </Section>
      </div>
      <div>
      <Section title="Items">
        <div className="overflow-hidden rounded-[14px] border border-slate-200">
          {c.items.map((x, i) => (
            <div key={i} className="flex items-start justify-between gap-3 border-b border-slate-100 px-4 py-2.5 text-[13.5px] last:border-0">
              <div className="min-w-0">
                <div className="font-medium text-slate-900">{x.name} <span className="font-normal text-slate-500">· {x.year}</span></div>
                <div className="text-[12px] text-slate-500">{x.hoa} · {x.ledger}</div>
              </div>
              <div className="num shrink-0 font-semibold text-slate-900">₹{inr(x.amt)}</div>
            </div>
          ))}
        </div>
      </Section>
      {c.status === "Paid" && (
        <Section title="Payment">
          <Rows rows={pay} />
        </Section>
      )}
      <Section title="Timeline">
        <Timeline items={tl} />
      </Section>
      {!!refunds.length && (
        <Section title="Refunds">
          {refunds.map((r) => (
            <LinkRow key={r.id} onClick={() => push({ kind: "refund", id: r.id })} right={<Badge s={r.state} />}>
              <b>{r.id}</b> · ₹{inr(r.amt)}
            </LinkRow>
          ))}
        </Section>
      )}
      </div>
      </div>
    </>
  );
}

function RefundView({ id, push }: { id: string; push: (r: Rec) => void }) {
  const { s } = useApp();
  const r = s.refunds.find((x) => x.id === id);
  if (!r) return <p className="text-sm text-slate-500">Refund {id} not found.</p>;
  const tl: Step[] = [{ t: "Requested by the department", d: `${r.at} · ${r.by}`, tone: "info" }];
  if (r.state !== "Requested") tl.push({ t: r.state === "Rejected" ? "Rejected by Supervisor" : "Approved by Supervisor", d: [r.dec, r.decRm].filter(Boolean).join(" · ") || "—", tone: r.state === "Rejected" ? "bad" : "ok" });
  if (r.state === "Refunded") tl.push({ t: "Paid by the Accountant", d: `${dmy(r.paidDate)} · ${r.mode} · ${r.ref}`, tone: "ok" });
  return (
    <>
      <div className="grid gap-x-8 lg:grid-cols-2">
      <div>
      <Head eyebrow={`Refund · ${r.dept}`} title={r.id} badge={r.state} amount={r.amt} />
      <Section title="Challan">
        <div className="-mx-3">
          <LinkRow onClick={() => push({ kind: "challan", no: r.no })}>
            <b>{r.no}</b>
            <div className="text-[12.5px] text-slate-500">{r.payer}</div>
          </LinkRow>
        </div>
      </Section>
      <Section title="Request">
        <Rows rows={[["Reason", r.reason], ["Remarks", r.rm || "—"], ["Raised by", r.by], ["Raised on", r.at]]} />
      </Section>
      </div>
      <div>
      {r.state === "Refunded" && (
        <Section title="Payment">
          <Rows rows={[["Mode", r.mode], ["Reference", r.ref], ["Paid on", dmy(r.paidDate)]]} />
        </Section>
      )}
      <Section title="Timeline">
        <Timeline items={tl} />
      </Section>
      </div>
      </div>
    </>
  );
}

function InfoView({ rec, push }: { rec: Extract<Rec, { kind: "info" }>; push: (r: Rec) => void }) {
  const { s } = useApp();
  const list = (rec.challans ?? []).map((no) => findChallan(s, no)).filter((c): c is NonNullable<typeof c> => !!c);
  return (
    <>
      <div className="grid gap-x-8 lg:grid-cols-2">
      <div>
      <Head eyebrow={rec.eyebrow} title={rec.title} badge={rec.badge} />
      <Section title="Summary">
        <Rows rows={rec.rows} />
      </Section>
      </div>
      <div>
      {rec.challans && (
        <Section title={`Challans (${list.length})`}>
          {list.length ? (
            <div className="-mx-3">
              <div className="max-h-[56vh] overflow-y-auto">{list.slice(0, 50).map((c) => (
                <LinkRow key={c.no} onClick={() => push({ kind: "challan", no: c.no })} right={<span className="num text-[13px] font-semibold text-slate-900">₹{inr(c.amt)}</span>}>
                  <div className="truncate font-medium text-slate-900">{c.no}</div>
                  <div className="truncate text-[12.5px] text-slate-500">{c.payer} · {displayStatus(s, c)}</div>
                </LinkRow>
              ))}</div>
            </div>
          ) : (
            <p className="text-[13.5px] text-slate-500">None</p>
          )}
        </Section>
      )}
      </div>
      </div>
    </>
  );
}
