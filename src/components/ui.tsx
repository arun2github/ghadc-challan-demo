"use client";

import { X } from "lucide-react";
import { useEffect, useRef } from "react";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/* ---------------- Button ---------------- */
type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "outline" | "danger" | "success" | "ghost";
  size?: "sm" | "md" | "lg";
};
export function Button({ variant = "primary", size = "md", className, ...p }: BtnProps) {
  return (
    <button
      type="button"
      {...p}
      className={cx(
        "inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md font-semibold transition-colors duration-150",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-500 disabled:cursor-not-allowed disabled:opacity-45",
        size === "sm" && "h-8 px-3 text-[13px]",
        size === "md" && "h-10 px-4 text-sm",
        size === "lg" && "h-12 px-6 text-base",
        variant === "primary" && "bg-navy-800 text-white hover:bg-navy-700",
        variant === "outline" && "border border-slate-300 bg-white text-navy-800 hover:bg-navy-50",
        variant === "danger" && "border border-red-200 bg-white text-red-700 hover:bg-red-50",
        variant === "success" && "bg-emerald-700 text-white hover:bg-emerald-800",
        variant === "ghost" && "text-navy-700 hover:bg-navy-50",
        className,
      )}
    />
  );
}

/* ---------------- Card ---------------- */
export function Card({ title, actions, children, className, bodyClass }: { title?: React.ReactNode; actions?: React.ReactNode; children: React.ReactNode; className?: string; bodyClass?: string }) {
  return (
    <section className={cx("rounded-lg border border-slate-200 bg-white shadow-[0_1px_2px_rgba(16,24,40,.04)]", className)}>
      {(title || actions) && (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
          {title && (typeof title === "string" ? <h2 className="text-base font-semibold text-navy-800">{title}</h2> : <div className="min-w-0 max-w-full">{title}</div>)}
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={cx("p-5", bodyClass)}>{children}</div>
    </section>
  );
}

/* ---------------- Page header ---------------- */
export function PageHeader({ title, sub, actions, icon }: { title: string; sub?: React.ReactNode; actions?: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
      <div className="flex items-center gap-3">
        {icon && <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-navy-800 text-white">{icon}</div>}
        <div>
          <h1 className="text-[22px] font-semibold leading-tight text-navy-800">{title}</h1>
          {sub && <div className="mt-0.5 text-sm text-slate-500">{sub}</div>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/* ---------------- Status badge ---------------- */
const BADGE: Record<string, string> = {
  Paid: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  Refunded: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  Received: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  Posted: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  Matches: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  "Not paid": "bg-gold-50 text-gold-700 ring-amber-200",
  Unpaid: "bg-gold-50 text-gold-700 ring-amber-200",
  Requested: "bg-gold-50 text-gold-700 ring-amber-200",
  Pending: "bg-gold-50 text-gold-700 ring-amber-200",
  Approved: "bg-navy-50 text-navy-600 ring-navy-200",
  Open: "bg-navy-50 text-navy-600 ring-navy-200",
  Closed: "bg-slate-100 text-slate-700 ring-slate-200",
  Lapsed: "bg-slate-100 text-slate-500 ring-slate-200",
  Cancelled: "bg-slate-100 text-slate-500 ring-slate-200 line-through",
  Rejected: "bg-red-50 text-red-700 ring-red-200",
  Difference: "bg-red-50 text-red-700 ring-red-200",
};
export function Badge({ s, children }: { s: string; children?: React.ReactNode }) {
  return (
    <span className={cx("inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset", BADGE[s] || BADGE.Closed)}>
      {children ?? s}
    </span>
  );
}

/* ---------------- KPI ---------------- */
export function Kpi({ label, value, sub, tone = "slate", icon }: { label: string; value: React.ReactNode; sub?: React.ReactNode; tone?: "slate" | "navy" | "gold" | "green"; icon?: React.ReactNode }) {
  return (
    <div
      className={cx(
        "rounded-lg border border-slate-200 border-t-[3px] bg-white px-4 py-3",
        tone === "slate" && "border-t-navy-100",
        tone === "navy" && "border-t-navy-800",
        tone === "gold" && "border-t-gold-500",
        tone === "green" && "border-t-emerald-600",
      )}
    >
      <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wide text-slate-500">
        {label}
        {icon && <span className="text-slate-400">{icon}</span>}
      </div>
      <div className="num mt-1 text-2xl font-semibold text-navy-800">{value}</div>
      {sub && <div className="num text-[13px] text-slate-500">{sub}</div>}
    </div>
  );
}

/* ---------------- Form controls ---------------- */
export const inputCls =
  "h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-ink placeholder:text-slate-400 transition-colors focus:border-navy-500 focus:outline-none focus:ring-2 focus:ring-navy-100 disabled:bg-slate-100";

export function Field({ label, htmlFor, hint, error, className, children, required }: { label: string; htmlFor?: string; hint?: React.ReactNode; error?: string; className?: string; children: React.ReactNode; required?: boolean }) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1 block text-[13px] font-medium text-slate-700">
        {label}
        {required && <span className="ml-0.5 text-red-600">*</span>}
      </label>
      {children}
      {error ? <p className="mt-1 text-xs font-medium text-red-700">{error}</p> : hint ? <p className="mt-1 min-h-4 text-xs text-slate-500">{hint}</p> : null}
    </div>
  );
}

export function Input(p: React.ComponentProps<"input">) {
  return <input {...p} className={cx(inputCls, "read-only:bg-slate-100", p.className)} />;
}
export function Select({ className, ...p }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...p} className={cx(inputCls, "cursor-pointer pr-8", className)} />;
}

/* ---------------- Alert ---------------- */
export function Msg({ kind = "info", children, className }: { kind?: "ok" | "bad" | "info" | "warn"; children: React.ReactNode; className?: string }) {
  return (
    <div
      role={kind === "bad" ? "alert" : "status"}
      className={cx(
        "rounded-md px-3.5 py-2.5 text-sm",
        kind === "ok" && "bg-emerald-50 text-emerald-800",
        kind === "bad" && "bg-red-50 text-red-700",
        kind === "info" && "bg-navy-50 text-navy-800",
        kind === "warn" && "bg-gold-50 text-gold-700",
        className,
      )}
    >
      {children}
    </div>
  );
}

/* ---------------- Segmented tabs ---------------- */
export function Seg<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: { v: T; label: string; count?: number }[] }) {
  return (
    <div role="tablist" className="inline-flex max-w-full overflow-x-auto rounded-md border border-slate-300 bg-white p-0.5">
      {items.map((it) => (
        <button
          key={it.v}
          role="tab"
          aria-selected={value === it.v}
          type="button"
          onClick={() => onChange(it.v)}
          className={cx(
            "inline-flex h-8 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded px-3 text-[13px] font-semibold transition-colors",
            value === it.v ? "bg-navy-800 text-white" : "text-slate-600 hover:bg-navy-50",
          )}
        >
          {it.label}
          {!!it.count && (
            <span className={cx("rounded-full px-1.5 text-[11px]", value === it.v ? "bg-white/20" : "bg-gold-50 text-gold-700")}>{it.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}

/* ---------------- Table ---------------- */
export function Table({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cx(
        "overflow-x-auto rounded-lg border border-navy-200 bg-white shadow-[0_1px_3px_rgba(27,47,87,.08)]",
        // zebra striping on body rows
        "[&_tbody_tr:nth-child(even)]:bg-[#f7f9fc]",
        // no border under the last body row (footer / wrapper border takes over)
        "[&_tbody_tr:last-child_td]:border-b-0",
        className,
      )}
    >
      <table className="w-full border-collapse text-sm">{children}</table>
    </div>
  );
}
export const th =
  "bg-navy-800 px-3.5 py-3 text-left text-[11.5px] font-semibold uppercase tracking-[0.06em] text-white/90 whitespace-nowrap border-b-2 border-gold-500 first:pl-4 last:pr-4 print:bg-navy-50 print:text-navy-800";
export const thR = th + " text-right";
export const td = "px-3.5 py-3 align-middle border-b border-slate-300 text-slate-700 first:pl-4 last:pr-4";
export const tdR = td + " num text-right whitespace-nowrap font-medium text-ink";
export const trHover = "transition-colors duration-150 hover:!bg-gold-50/70";
export const tfoot =
  "bg-navy-50 font-semibold text-navy-800 [&_td]:border-t-2 [&_td]:border-navy-200 [&_td]:border-b-0 [&_td]:text-navy-800";

export function Empty({ cols, children = "Nothing to show" }: { cols: number; children?: React.ReactNode }) {
  return (
    <tr>
      <td colSpan={cols} className="px-3 py-8 text-center text-sm text-slate-500">{children}</td>
    </tr>
  );
}

/* ---------------- Modal ---------------- */
export function Modal({ open, onClose, title, children, footer, wide }: { open: boolean; onClose: () => void; title: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const k = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    document.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    const t = setTimeout(() => {
      const f = ref.current?.querySelector<HTMLElement>("[data-autofocus],input:not([readonly]),select,textarea");
      (f || ref.current)?.focus();
    }, 20);
    return () => {
      clearTimeout(t);
      document.removeEventListener("keydown", k);
      document.body.style.overflow = "";
      prev?.focus?.();
    };
  }, [open]);
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 px-3 py-8 print:static print:block print:bg-transparent print:p-0"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" className={cx("w-full rounded-xl bg-white shadow-2xl outline-none print:shadow-none", wide ? "max-w-4xl" : "max-w-lg")}>
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5 print:hidden">
          <h3 className="text-base font-semibold text-navy-800">{title}</h3>
          <button type="button" aria-label="Close" onClick={onClose} className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-slate-500 hover:bg-slate-100">
            <X size={18} />
          </button>
        </div>
        <div className="px-5 py-4">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 px-5 py-3 print:hidden">{footer}</div>}
      </div>
    </div>
  );
}

/* ---------------- Confirm ---------------- */
export type ConfirmState = { msg: React.ReactNode; label?: string; danger?: boolean; onYes: () => void } | null;
export function Confirm({ state, onClose }: { state: ConfirmState; onClose: () => void }) {
  return (
    <Modal
      open={!!state}
      onClose={onClose}
      title="Please confirm"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Back</Button>
          <Button
            data-autofocus
            variant={state?.danger ? "danger" : "primary"}
            onClick={() => {
              const f = state?.onYes;
              onClose();
              f?.();
            }}
          >
            {state?.label || "Confirm"}
          </Button>
        </>
      }
    >
      <p className="text-[15px] text-slate-700">{state?.msg}</p>
    </Modal>
  );
}

/* ---------------- Key-value list ---------------- */
export function KV({ rows, keyWidth = 130 }: { rows: [React.ReactNode, React.ReactNode][]; keyWidth?: number }) {
  return (
    <dl className="grid gap-x-3 gap-y-1.5 text-sm" style={{ gridTemplateColumns: `${keyWidth}px 1fr` }}>
      {rows.map(([k, v], i) => (
        <div key={i} className="contents">
          <dt className="text-slate-500">{k}</dt>
          <dd className="min-w-0 text-ink">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
