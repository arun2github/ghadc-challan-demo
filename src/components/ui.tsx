"use client";

import { X } from "lucide-react";
import { useEffect, useRef } from "react";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/* ---------------- Button ---------------- */
type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "gold" | "outline" | "danger" | "success" | "ghost";
  size?: "sm" | "md" | "lg";
};
export function Button({ variant = "primary", size = "md", className, ...p }: BtnProps) {
  return (
    <button
      type="button"
      {...p}
      className={cx(
        // Apple pill: flat fill, no shadow/gradient; press feedback via scale
        "inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full font-medium tracking-[-0.01em] [&_svg]:shrink-0",
        "transition-[transform,background-color,border-color,color] duration-200 ease-out active:scale-[0.96]",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
        "disabled:pointer-events-none disabled:opacity-40",
        size === "sm" && "h-9 px-4 text-[13px] sm:h-8 sm:px-3.5",
        size === "md" && "h-10 px-5 text-[14px]",
        size === "lg" && "h-12 px-7 text-[16px]",
        variant === "primary" && "bg-brand-700 text-white hover:bg-brand-600",
        variant === "gold" && "bg-[#1d1d1f] text-white hover:bg-[#333336]",
        variant === "success" && "bg-[#1f8a4c] text-white hover:bg-[#23994f]",
        variant === "outline" && "border border-slate-300 bg-white text-navy-600 hover:border-navy-500 hover:bg-navy-50",
        variant === "danger" && "border border-red-200 bg-white text-red-700 hover:border-red-400 hover:bg-red-50",
        variant === "ghost" && "text-navy-600 hover:bg-navy-50",
        className,
      )}
    />
  );
}

/* ---------------- Card ---------------- */
export function Card({ title, actions, children, className, bodyClass }: { title?: React.ReactNode; actions?: React.ReactNode; children: React.ReactNode; className?: string; bodyClass?: string }) {
  return (
    <section className={cx("min-w-0 rounded-[18px] border border-black/[.06] bg-white", className)}>
      {(title || actions) && (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
          {title && (typeof title === "string" ? <h2 className="text-[17px] font-semibold tracking-[-0.022em] text-slate-900">{title}</h2> : <div className="min-w-0 max-w-full">{title}</div>)}
          {actions && <div className="ml-auto flex flex-wrap items-center justify-end gap-2">{actions}</div>}
        </header>
      )}
      <div className={cx(!/(^|\s)p[xytrbl]?-/.test(bodyClass ?? "") && "p-6", bodyClass)}>{children}</div>
    </section>
  );
}

/* ---------------- Page header ---------------- */
export function PageHeader({ title, sub, actions, icon }: { title: string; sub?: React.ReactNode; actions?: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <div className="reveal is-in mb-6 flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-4">
        {icon && <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] bg-brand-700 text-white">{icon}</div>}
        <div>
          <h1 className="text-[28px] font-semibold leading-[1.1] tracking-[-0.025em] text-slate-900">{title}</h1>
          {sub && <div className="mt-1 text-[14px] text-slate-500">{sub}</div>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 sm:ml-auto sm:justify-end">{actions}</div>}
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
    <span className={cx("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset before:h-1.5 before:w-1.5 before:rounded-full before:bg-current before:opacity-70", BADGE[s] || BADGE.Closed)}>
      {children ?? s}
    </span>
  );
}

/* ---------------- KPI ---------------- */
const KPI_TONE = {
  slate: { tile: "bg-navy-50 text-navy-600", glow: "bg-navy-100" },
  navy: { tile: "bg-brand-700 text-white", glow: "bg-navy-200" },
  gold: { tile: "bg-amber-50 text-amber-700", glow: "bg-amber-100" },
  green: { tile: "bg-emerald-50 text-emerald-700", glow: "bg-emerald-100" },
} as const;
export function Kpi({ label, value, sub, tone = "slate", icon }: { label: string; value: React.ReactNode; sub?: React.ReactNode; tone?: keyof typeof KPI_TONE; icon?: React.ReactNode }) {
  const t = KPI_TONE[tone];
  return (
    <div className="group relative h-full overflow-hidden rounded-[18px] border border-black/[.06] bg-white p-5 transition-colors duration-200 hover:border-black/[.12]">
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[13px] font-medium text-slate-500">{label}</div>
          <div className="num mt-2 text-[28px] font-semibold leading-none tracking-[-0.02em] text-slate-900">{value}</div>
          {sub && <div className="num mt-2 text-[13px] text-slate-500">{sub}</div>}
        </div>
        {icon && <span className={cx("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl", t.tile)}>{icon}</span>}
      </div>
    </div>
  );
}

/* ---------------- Form controls ---------------- */
export const inputCls =
  "h-11 w-full min-w-0 rounded-full border border-slate-300 bg-white px-4 text-[15px] text-slate-900 placeholder:text-slate-400 transition-[border-color,box-shadow] duration-200 hover:border-slate-400 focus:border-brand-600 focus:outline-none focus:ring-4 focus:ring-navy-100 disabled:bg-slate-100";

export function Field({ label, htmlFor, hint, error, className, children, required }: { label: string; htmlFor?: string; hint?: React.ReactNode; error?: string; className?: string; children: React.ReactNode; required?: boolean }) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1.5 block text-[13px] font-medium text-slate-600">
        {label}
        {required && <span className="ml-0.5 text-red-600">*</span>}
      </label>
      {children}
      {error ? <p className="mt-1 text-xs font-medium text-red-700">{error}</p> : hint ? <p className="mt-1 min-h-4 text-xs text-slate-500">{hint}</p> : null}
    </div>
  );
}

/** inputCls is full-width; a caller that sets its own width (w-auto, w-40…) gets that instead of w-full. */
const fieldCls = (extra?: string) => (/(^|\s)w-/.test(extra ?? "") ? inputCls.replace(/(^|\s)w-full(?=\s|$)/, "") : inputCls);
export function Input(p: React.ComponentProps<"input">) {
  return <input {...p} className={cx(fieldCls(p.className), "read-only:bg-slate-100", p.className)} />;
}
export function Select({ className, ...p }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...p} className={cx(fieldCls(className), "select-chevron cursor-pointer pr-11", className)} />;
}

/* ---------------- Alert ---------------- */
export function Msg({ kind = "info", children, className }: { kind?: "ok" | "bad" | "info" | "warn"; children: React.ReactNode; className?: string }) {
  return (
    <div
      role={kind === "bad" ? "alert" : "status"}
      className={cx(
        "rounded-xl px-4 py-3 text-sm ring-1 ring-inset",
        kind === "ok" && "bg-emerald-50 text-emerald-800 ring-emerald-200",
        kind === "bad" && "bg-red-50 text-red-700 ring-red-200",
        kind === "info" && "bg-navy-50 text-navy-800 ring-navy-100",
        kind === "warn" && "bg-amber-50 text-amber-800 ring-amber-200",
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
    <div role="tablist" className="inline-flex max-w-full overflow-x-auto rounded-full bg-slate-100 p-1">
      {items.map((it) => (
        <button
          key={it.v}
          role="tab"
          aria-selected={value === it.v}
          type="button"
          onClick={() => onChange(it.v)}
          className={cx(
            "inline-flex h-8 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[13px] font-semibold transition-colors",
            value === it.v ? "bg-white text-slate-900 shadow-[0_1px_3px_rgba(0,0,0,.12)]" : "text-slate-500 hover:text-slate-900",
          )}
        >
          {it.label}
          {!!it.count && (
            <span className={cx("rounded-full px-1.5 text-[11px]", value === it.v ? "bg-navy-50 text-navy-600" : "bg-slate-200 text-slate-600")}>{it.count}</span>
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
        "overflow-x-auto rounded-xl border border-slate-200 bg-white",
        // zebra striping on body rows
        "[&_tbody_tr:nth-child(even)]:bg-slate-50/60",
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
  "bg-slate-50 px-3.5 py-3 text-left text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500 whitespace-nowrap border-b border-slate-200 first:pl-5 last:pr-5";
export const thR = th + " text-right";
export const td = "px-3.5 py-3.5 align-middle border-b border-slate-200 text-slate-700 first:pl-5 last:pr-5";
export const tdR = td + " num text-right whitespace-nowrap font-semibold text-slate-900";
export const trHover = "transition-colors duration-150 hover:!bg-navy-50/60";
export const tfoot =
  "bg-slate-50 font-bold text-slate-900 [&_td]:border-t [&_td]:border-slate-300 [&_td]:border-b-0 [&_td]:text-slate-900";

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
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/40 px-3 py-10 backdrop-blur-[3px] print:static print:block print:bg-transparent print:p-0"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" className={cx("modal-in w-full rounded-[18px] bg-white shadow-[0_30px_80px_-20px_rgba(0,0,0,.35)] outline-none print:shadow-none", wide ? "max-w-4xl" : "max-w-lg")}>
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-6 py-4 print:hidden">
          <h3 className="text-base font-bold text-slate-900">{title}</h3>
          <button type="button" aria-label="Close" onClick={onClose} className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-slate-500 hover:bg-slate-100">
            <X size={18} />
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 bg-slate-50/60 px-6 py-4 rounded-b-[18px] print:hidden">{footer}</div>}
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
