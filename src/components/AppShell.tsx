"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  CalendarDays,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Repeat,
  Check,
  ChevronDown,
  LayoutGrid,
  RotateCcw,
  ScanSearch,
  Sun,
  X,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { dmy } from "@/lib/format";
import { COUNTERS, ROLES } from "@/lib/masters";
import { ctr } from "@/lib/sel";
import { setDesk, useDesk } from "@/lib/session";
import { DESK_MENU, screenOf, setDeskView, useDeskView } from "@/lib/deskNav";
import { ROLE_LOOK, RolePicker } from "./RolePicker";
import { RecordProvider } from "./RecordView";
import { Confirm, ConfirmState, cx } from "./ui";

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

/** The desk screen that carries the live count badge in the sidebar. */
const BADGE_ON = { department: "register", teller: "receive", cashier: "counters", accountant: "refunds", supervisor: "approvals" } as const;
const THEME_KEY = "ghadc_theme";
const SIDEBAR_KEY = "ghadc_sidebar_min";

type B = { n: number; tone: string } | null;

export function AppShell({ children }: { children: React.ReactNode }) {
  const { s, reset, toast } = useApp();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [mini, setMini] = useState(false);
  const [dark, setDark] = useState(false);
  const [confirm, setConfirm] = useState<ConfirmState>(null);
  const active = (h: string) => (h === "/" ? path === "/" : path.startsWith(h));
  const desk = useDesk();
  const pathRole = ROLES.find((r) => path.startsWith("/" + r.key));
  const role = ROLES.find((r) => r.key === desk?.role);
  const screen = useDeskView(role?.key);

  // a deep link to another desk (e.g. /teller) switches the signed-in desk to it
  useEffect(() => {
    if (desk && pathRole && desk.role !== pathRole.key) setDesk({ role: pathRole.key });
  }, [desk, pathRole]);

  // restore saved preferences (theme class itself is applied before paint by the script in layout.tsx)
  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark")); // eslint-disable-line react-hooks/set-state-in-effect
    setMini(localStorage.getItem(SIDEBAR_KEY) === "1");
  }, []);
  // close the mobile drawer on navigation
  useEffect(() => setOpen(false), [path]); // eslint-disable-line react-hooks/set-state-in-effect

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem(THEME_KEY, next ? "dark" : "light");
  };
  const toggleMini = () => {
    const next = !mini;
    setMini(next);
    localStorage.setItem(SIDEBAR_KEY, next ? "1" : "0");
  };

  const d = s.today;
  const today = s.challans.filter((c) => c.date === d);
  const badge: Record<string, B> = {
    department: { n: today.length, tone: "bg-slate-100 text-slate-600" },
    teller: { n: today.filter((c) => c.status === "Unpaid").length, tone: "bg-amber-100 text-amber-800" },
    cashier: { n: COUNTERS.filter((k) => ctr(s, d, k).closed && !s.hand[d + "|" + k]).length, tone: "bg-amber-100 text-amber-800" },
    accountant: { n: s.refunds.filter((r) => r.state === "Approved").length, tone: "bg-emerald-100 text-emerald-800" },
    supervisor: { n: s.refunds.filter((r) => r.state === "Requested").length, tone: "bg-rose-100 text-rose-700" },
  };

  const title = path.startsWith("/verify") ? "Verify challan" : (pathRole ? (pathRole.key === role?.key && screen !== "dashboard" ? `${pathRole.label} · ${screenOf(pathRole.key, screen).label}` : `${pathRole.label} desk`) : "");

  /** collapsed = icon-only rail (desktop only; the mobile drawer is always expanded) */
  const sidebar = (collapsed: boolean) => {
    const item = (href: string, label: string, I: React.ElementType, b?: B, onSel?: boolean, go?: () => void) => {
      const on = onSel ?? active(href);
      return (
        <Link
          key={href}
          href={href}
          onClick={go}
          title={collapsed ? label : undefined}
          aria-label={collapsed ? label : undefined}
          aria-current={on ? "page" : undefined}
          className={cx(
            "group relative flex items-center rounded-lg text-[13.5px] font-medium transition-all duration-200",
            collapsed ? "mx-auto h-10 w-10 justify-center" : "h-9 gap-2.5 px-1.5",
            on ? "bg-slate-100 font-semibold text-slate-900" : "text-slate-600 hover:bg-slate-100/70 hover:text-slate-900",
          )}
        >
          <span
            className={cx(
              "relative flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition-colors",
              on ? "text-brand-700" : "text-slate-500 group-hover:text-slate-900",
              !collapsed && (on ? "bg-white shadow-[0_1px_2px_rgba(0,0,0,.08)]" : ""),
            )}
          >
            <I size={16} />
            {collapsed && !!b?.n && <span className={cx("absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full ring-2", "bg-[#ff9f0a] ring-white")} />}
          </span>
          {!collapsed && <span className="flex-1 truncate">{label}</span>}
          {!collapsed && !!b?.n && <span className={cx("num min-w-6 rounded-full px-1.5 py-0.5 text-center text-[11px] font-bold", b.tone)}>{b.n}</span>}
        </Link>
      );
    };
    const heading = (t: string) =>
      collapsed ? <div className="mx-auto mb-2 h-px w-8 bg-slate-200" aria-hidden /> : <div className="px-2.5 pb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-slate-400">{t}</div>;

    return (
      <div className="flex h-full flex-col">
        <Link href={role ? "/" + role.key : "/"} className={cx("flex items-center gap-2.5 pb-5 pt-5", collapsed ? "justify-center px-2" : "px-4")} title="GHADC e-Challan">
          <Seal size={collapsed ? 38 : 38} />
          {!collapsed && (
            <div className="min-w-0 leading-tight">
              <div className="whitespace-nowrap text-[15px] font-bold text-slate-900">e-Challan</div>
              <div className="truncate text-[11px] text-slate-500">GHADC · Tura</div>
            </div>
          )}
        </Link>

        <nav aria-label="Main" className={cx("flex-1 space-y-5 overflow-y-auto pb-4", collapsed ? "px-2" : "px-3")}>
          {role && (
            <div>
              {heading(`${role.label} desk`)}
              <div className="space-y-0.5">
                {DESK_MENU[role.key].map((m) =>
                  item(
                    "/" + role.key + (m.id === "dashboard" ? "" : "#" + m.id),
                    m.label,
                    m.icon,
                    m.id === BADGE_ON[role.key] ? badge[role.key] : undefined,
                    path === "/" + role.key && screen === m.id,
                    () => setDeskView(role.key, m.id),
                  ),
                )}
              </div>
            </div>
          )}
          <div>
            {heading("Tools")}
            <div className="space-y-1">{item("/verify", "Verify challan", ScanSearch)}</div>
          </div>
        </nav>

        {collapsed ? (
          <div className="mb-4 flex flex-col items-center gap-2">
            <span title={`Business date ${dmy(s.today)}`} className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50 text-navy-600">
              <CalendarDays size={17} />
            </span>
          </div>
        ) : (
          <div className="m-3 rounded-[14px] bg-slate-50 p-3.5">
            <div className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-wider text-navy-600">
              <CalendarDays size={13} /> Business date
            </div>
            <div className="num mt-1 text-base font-bold text-slate-900">{dmy(s.today)}</div>
            <div className="mt-0.5 text-[11.5px] leading-snug text-slate-500">Cash at Tura office counters only</div>
            <button
              type="button"
              onClick={() => setConfirm({ msg: "Reset all demo data back to the starting sample?", label: "Reset demo", danger: true, onYes: () => { reset(); toast("Demo data reset"); } })}
              className="mt-2.5 inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-navy-600 hover:text-navy-800 hover:underline"
            >
              <RotateCcw size={12} /> Reset demo data
            </button>
          </div>
        )}
      </div>
    );
  };

  const iconBtn = "flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900";

  // no desk chosen yet: the entry screen replaces the whole shell (Verify stays reachable on its own)
  if (!desk && !path.startsWith("/verify")) return <RolePicker />;

  return (
    <RecordProvider>
    <div className="flex min-h-screen">
      {/* Sidebar: rail or full on desktop, drawer on mobile */}
      <aside
        className={cx(
          "sticky top-0 hidden h-screen shrink-0 border-r border-black/[.06] bg-white transition-[width] duration-300 ease-out lg:block print:hidden",
          mini ? "w-[72px]" : "w-[208px]",
        )}
      >
        {sidebar(mini)}
      </aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden print:hidden">
          <button type="button" aria-label="Close menu" className="absolute inset-0 cursor-default bg-slate-900/40 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
          <aside className="drawer-in absolute inset-y-0 left-0 w-[260px] bg-white shadow-2xl">
            <button type="button" aria-label="Close menu" onClick={() => setOpen(false)} className="absolute right-3 top-5 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-slate-500 hover:bg-slate-100">
              <X size={18} />
            </button>
            {sidebar(false)}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-40 border-b border-black/[.06] bg-slate-50/80 backdrop-blur-xl backdrop-saturate-150 print:hidden">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button type="button" aria-label="Open menu" onClick={() => setOpen(true)} className={cx(iconBtn, "lg:hidden")}>
              <Menu size={18} />
            </button>
            <button type="button" aria-label={mini ? "Expand sidebar" : "Collapse sidebar"} title={mini ? "Expand sidebar" : "Collapse sidebar"} onClick={toggleMini} className={cx(iconBtn, "hidden lg:flex")}>
              {mini ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
            </button>
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-medium text-slate-400">GHADC · Tura</div>
              <div className="truncate text-[17px] font-semibold leading-tight tracking-[-0.02em] text-slate-900">{title}</div>
            </div>
            <span className="hidden items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 md:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" /> Demo · dummy data
            </span>
            <button type="button" onClick={toggleTheme} aria-label={dark ? "Switch to light theme" : "Switch to dark theme"} title={dark ? "Light theme" : "Dark theme"} className={iconBtn}>
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            {role?.key === "department" && !path.startsWith("/department") && (
              <Link href="/department" className="hidden h-9 items-center gap-1.5 rounded-full bg-brand-700 px-4 text-[14px] font-medium text-white transition-[transform,background-color] hover:bg-brand-600 active:scale-[0.96] sm:inline-flex">
                <Plus size={16} /> New challan
              </Link>
            )}
            {role && <DeskSwitcher current={role.key} />}
            {role && (
              <div className="flex items-center gap-2.5 rounded-full border border-slate-200 bg-white py-1 pl-1 pr-1 sm:pr-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-700 text-xs font-semibold text-white">
                  {role.user.split(" ").map((w) => w[0]).join("").slice(0, 2)}
                </span>
                <div className="hidden leading-tight sm:block">
                  <div className="text-[13px] font-semibold text-slate-900">{role.user}</div>
                  <div className="text-[11px] text-slate-500">{role.label} desk</div>
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>

        <footer className="border-t border-slate-200/80 px-4 py-4 text-xs text-slate-500 sm:px-6 lg:px-8 print:hidden">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-1 sm:flex-row sm:justify-between">
            <span>© Garo Hills Autonomous District Council, Tura</span>
            <span>Payments are accepted only at the GHADC cash counters · Demo build, no database</span>
          </div>
        </footer>
      </div>

      <Confirm state={confirm} onClose={() => setConfirm(null)} />
    </div>
    </RecordProvider>
  );
}

/* ---------------- header: switch desk dropdown ---------------- */
function DeskSwitcher({ current }: { current: (typeof ROLES)[number]["key"] }) {
  const router = useRouter();
  const desk = useDesk();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    box.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const choose = (key: (typeof ROLES)[number]["key"]) => {
    setOpen(false);
    if (key === current) return;
    // keep the department / counter picked earlier when coming back to those desks
    setDesk({ role: key, ...(key === "department" ? { dept: desk?.dept } : {}), ...(key === "teller" ? { counter: desk?.counter } : {}) });
    setDeskView(key, "dashboard");
    router.push("/" + key);
  };

  const onMenuKey = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const items = [...(box.current?.querySelectorAll<HTMLElement>('[role="menuitemradio"], [role="menuitem"]') ?? [])];
    const i = items.indexOf(document.activeElement as HTMLElement);
    items[(i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus();
  };

  return (
    <div ref={box} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Switch desk"
        title="Switch desk"
        className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full bg-navy-50 px-3 text-[14px] font-medium text-navy-600 transition-[background-color,transform] hover:bg-navy-100 active:scale-[0.96] sm:px-4"
      >
        <Repeat size={16} />
        <span className="hidden sm:inline">Switch desk</span>
        <ChevronDown size={15} className={cx("hidden transition-transform duration-200 sm:block", open && "rotate-180")} />
      </button>

      {open && (
        <div role="menu" aria-label="Switch desk" onKeyDown={onMenuKey} className="modal-in absolute right-0 top-12 z-50 w-[290px] overflow-hidden rounded-[18px] border border-black/[.06] bg-white p-1.5 shadow-[0_20px_50px_-12px_rgba(0,0,0,.28)]">
          <div className="px-3 pb-1.5 pt-2 text-[11.5px] font-semibold uppercase tracking-[0.1em] text-slate-400">Switch desk</div>
          {ROLES.map((r) => {
            const { I, tile } = ROLE_LOOK[r.key];
            const on = r.key === current;
            return (
              <button
                key={r.key}
                type="button"
                role="menuitemradio"
                aria-checked={on}
                onClick={() => choose(r.key)}
                className={cx("flex w-full cursor-pointer items-center gap-3 rounded-[12px] px-2.5 py-2 text-left outline-none transition-colors hover:bg-slate-100 focus-visible:bg-slate-100", on && "bg-navy-50/70")}
              >
                <span className={cx("flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]", tile)}><I size={17} /></span>
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block text-[14px] font-semibold text-slate-900">{r.label}</span>
                  <span className="block truncate text-[12px] text-slate-500">{r.user}</span>
                </span>
                {on && <Check size={17} className="shrink-0 text-brand-700" />}
              </button>
            );
          })}
          <div className="my-1 h-px bg-slate-100" />
          <button
            type="button"
            role="menuitem"
            onClick={() => { setOpen(false); setDesk(null); }}
            className="flex w-full cursor-pointer items-center gap-3 rounded-[12px] px-2.5 py-2 text-left text-[13.5px] font-medium text-navy-600 outline-none transition-colors hover:bg-navy-50 focus-visible:bg-navy-50"
          >
            <span className="flex h-9 w-9 items-center justify-center"><LayoutGrid size={17} /></span>
            All desks…
          </button>
        </div>
      )}
    </div>
  );
}
