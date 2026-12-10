"use client";

import { useEffect, useRef, useState } from "react";
import { cx } from "@/components/ui";

/* Scroll reveal: adds .is-in once the element enters the viewport (see globals.css). */
export function Reveal({ children, className, delay = 0, as: Tag = "div" }: { children: React.ReactNode; className?: string; delay?: number; as?: "div" | "section" | "li" }) {
  const ref = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag ref={ref as never} className={cx("reveal min-w-0", inView && "is-in", className)} style={{ "--d": `${delay}ms` } as React.CSSProperties}>
      {children}
    </Tag>
  );
}

/* Counts up from 0 to value once mounted. */
export function CountUp({ value, format = (n: number) => String(Math.round(n)), ms = 900 }: { value: number; format?: (n: number) => string; ms?: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setN(value); // eslint-disable-line react-hooks/set-state-in-effect
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / ms);
      setN(value * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, ms]);
  return <>{format(n)}</>;
}

const k = (v: number) => (v >= 100000 ? `${(v / 100000).toFixed(1)}L` : v >= 1000 ? `${Math.round(v / 1000)}k` : String(v));

/* Grouped column chart: two series per category. */
export function Columns({ data, aLabel, bLabel }: { data: { label: string; a: number; b: number }[]; aLabel: string; bLabel: string }) {
  const W = 520, H = 220, L = 40, B = 26, T = 12;
  const max = Math.max(1, ...data.flatMap((d) => [d.a, d.b]));
  const step = Math.pow(10, Math.floor(Math.log10(max)));
  const top = Math.ceil(max / step) * step;
  const ticks = [0, top / 2, top];
  const cw = (W - L) / data.length;
  const bw = Math.min(16, cw / 3);
  const y = (v: number) => T + (H - T - B) * (1 - v / top);
  return (
    <div>
      <div className="mb-2 flex gap-4 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-brand-600" />{aLabel}</span>
        <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-[#c7c7cc]" />{bLabel}</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`${aLabel} vs ${bLabel}`}>
        <defs>
          <linearGradient id="gA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2997ff" /><stop offset="1" stopColor="#0071e3" /></linearGradient>
          <linearGradient id="gB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d2d2d7" /><stop offset="1" stopColor="#b8b8bd" /></linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W} y1={y(t)} y2={y(t)} stroke="var(--color-slate-200)" strokeDasharray={t ? "3 4" : undefined} />
            <text x={L - 6} y={y(t) + 4} textAnchor="end" fontSize="10" fill="var(--color-slate-500)">₹{k(t)}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const cx0 = L + cw * i + cw / 2;
          return (
            <g key={d.label}>
              <rect className="anim-bar" style={{ "--d": `${i * 70}ms` } as React.CSSProperties} x={cx0 - bw - 1} y={y(d.a)} width={bw} height={H - B - y(d.a)} rx="3" fill="url(#gA)">
                <title>{`${d.label}: ${aLabel} ₹${d.a.toLocaleString("en-IN")}`}</title>
              </rect>
              <rect className="anim-bar" style={{ "--d": `${i * 70 + 120}ms` } as React.CSSProperties} x={cx0 + 1} y={y(d.b)} width={bw} height={H - B - y(d.b)} rx="3" fill="url(#gB)">
                <title>{`${d.label}: ${bLabel} ₹${d.b.toLocaleString("en-IN")}`}</title>
              </rect>
              <text x={cx0} y={H - 8} textAnchor="middle" fontSize="10.5" fill="var(--color-slate-500)">{d.label}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

const DONUT = ["#0071e3", "#2997ff", "#7fb6f0", "#b3d4f7", "#c7c7cc"];

/* Donut with animated segments and a legend. */
export function Donut({ data, center, sub }: { data: { label: string; value: number }[]; center: React.ReactNode; sub: string }) {
  const total = data.reduce((a, d) => a + d.value, 0) || 1;
  const R = 52, C = 2 * Math.PI * R;
  const lens = data.map((d) => (d.value / total) * C);
  const starts = lens.map((_, i) => lens.slice(0, i).reduce((a, b) => a + b, 0));
  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row">
      <div className="relative h-40 w-40 shrink-0">
        <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90" role="img" aria-label="Collection share">
          <circle cx="70" cy="70" r={R} fill="none" stroke="var(--color-navy-50)" strokeWidth="18" />
          {data.map((d, i) => {
            const len = lens[i];
            return (
              <g key={d.label} transform={`rotate(${(starts[i] / C) * 360} 70 70)`}>
                <circle
                  className="anim-draw"
                  style={{ "--len": len, "--d": `${i * 160}ms` } as React.CSSProperties}
                  cx="70" cy="70" r={R} fill="none" stroke={DONUT[i % DONUT.length]} strokeWidth="18"
                  strokeDasharray={`${len} ${C}`}
                >
                  <title>{`${d.label}: ₹${d.value.toLocaleString("en-IN")}`}</title>
                </circle>
              </g>
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <div className="num text-lg font-bold text-navy-800">{center}</div>
          <div className="text-[11px] text-slate-500">{sub}</div>
        </div>
      </div>
      <ul className="w-full space-y-2 text-sm">
        {data.map((d, i) => (
          <li key={d.label} className="flex items-center gap-2">
            <i className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: DONUT[i % DONUT.length] }} />
            <span className="min-w-0 flex-1 truncate text-slate-700">{d.label}</span>
            <span className="num font-semibold text-navy-800">{Math.round((d.value / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* Horizontal progress bars. */
export function HBars({ data }: { data: { label: string; value: number; note: React.ReactNode }[] }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <ul className="space-y-4">
      {data.map((d, i) => (
        <li key={d.label}>
          <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
            <span className="font-semibold text-navy-800">{d.label}</span>
            <span className="text-xs text-slate-500">{d.note}</span>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-navy-50">
            <div
              className="anim-barx h-full rounded-full bg-brand-600"
              style={{ width: `${(d.value / max) * 100}%`, "--d": `${i * 150}ms` } as React.CSSProperties}
            />
          </div>
          <div className="num mt-1 text-right text-xs font-semibold text-slate-700">₹{d.value.toLocaleString("en-IN")}</div>
        </li>
      ))}
    </ul>
  );
}

/* Titled chart panel used by the main and desk dashboards. */
export function ChartCard({ title, sub, icon, children, delay = 0 }: { title: string; sub: string; icon: React.ReactNode; children: React.ReactNode; delay?: number }) {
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
