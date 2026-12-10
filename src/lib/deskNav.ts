"use client";

import { useSyncExternalStore } from "react";
import {
  Activity, AlertTriangle, BadgeCheck, Banknote, ClipboardCheck, FilePlus2, FileSpreadsheet, FileText, Landmark, LayoutDashboard, ListChecks, type LucideIcon,
  ReceiptText, RotateCcw, Scale, ScanLine, Store, Users, Wallet,
} from "lucide-react";
import type { RoleKey } from "./masters";

/** One screen inside a desk, shown as a sidebar menu item and as a tile on the desk dashboard. */
export type DeskScreen = { id: string; label: string; icon: LucideIcon; desc: string };

const DASH: DeskScreen = { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, desc: "Today at a glance" };

export const DESK_MENU: Record<RoleKey, DeskScreen[]> = {
  department: [
    DASH,
    { id: "new", label: "New challan", icon: FilePlus2, desc: "Issue a challan for a payer; it is valid for payment today only." },
    { id: "verify", label: "Verify payment", icon: BadgeCheck, desc: "Scan the QR or enter the number to confirm it is paid before giving the service." },
    { id: "register", label: "Challan register", icon: ListChecks, desc: "Today's and lapsed challans: reprint, cancel an unpaid one, or reissue." },
    { id: "refunds", label: "Refund requests", icon: RotateCcw, desc: "Raise a refund on a paid challan and track Supervisor approval." },
  ],
  teller: [
    DASH,
    { id: "receive", label: "Receive payment", icon: ScanLine, desc: "Scan the challan, take the cash and print the receipt." },
    { id: "received", label: "Received today", icon: ReceiptText, desc: "Every payment taken at this counter today, with receipts." },
  ],
  cashier: [
    DASH,
    { id: "counters", label: "Receive from counters", icon: Store, desc: "Count each closed counter's cash and Copy 1 slips, then close the day." },
    { id: "deposit", label: "Bank deposit", icon: Landmark, desc: "Record the bank deposit slips once the day is closed." },
    { id: "report", label: "Daily report", icon: FileText, desc: "The day's collection report by counter and department, ready to print." },
  ],
  accountant: [
    DASH,
    { id: "reconcile", label: "Reconciliation", icon: Scale, desc: "System vs cash received vs bank deposit, day by day." },
    { id: "reports", label: "Collection reports", icon: FileSpreadsheet, desc: "Challan list, head-wise, department-wise and AO-wise totals; Excel export." },
    { id: "refunds", label: "Refund payments", icon: Banknote, desc: "Pay refunds the Supervisor approved and record the payment reference." },
    { id: "tally", label: "Tally export", icon: Wallet, desc: "Download Tally XML (day, period, ledger masters) and confirm posting." },
  ],
  supervisor: [
    DASH,
    { id: "approvals", label: "Refund approvals", icon: ClipboardCheck, desc: "Approve or reject refund requests raised by departments." },
    { id: "exceptions", label: "Exceptions", icon: AlertTriangle, desc: "Cancellations, reprints, cash differences and missing deposits." },
    { id: "services", label: "Services", icon: ListChecks, desc: "Service master: heads of account, Tally ledgers and fixed rates." },
    { id: "officers", label: "Officers", icon: Users, desc: "Assessing officers by department." },
    { id: "log", label: "Activity log", icon: Activity, desc: "Who did what, and when, across every desk." },
  ],
};

export const screenOf = (role: RoleKey, id: string) => DESK_MENU[role].find((x) => x.id === id) ?? DASH;

/* ---- current screen per desk: in memory, mirrored to the URL hash (e.g. /accountant#tally) ---- */
const views: Partial<Record<RoleKey, string>> = {};
const subs = new Set<() => void>();
const valid = (role: RoleKey, id: string) => DESK_MENU[role].some((x) => x.id === id);

function fromHash(role: RoleKey) {
  if (typeof window === "undefined" || window.location.pathname !== "/" + role) return null;
  const h = decodeURIComponent(window.location.hash.slice(1));
  return valid(role, h) ? h : null;
}

/** Switch a desk to one of its screens. Call before (or instead of) navigating to /{role}. */
export function setDeskView(role: RoleKey, id: string) {
  views[role] = valid(role, id) ? id : "dashboard";
  if (typeof window !== "undefined" && window.location.pathname === "/" + role) {
    try {
      window.history.replaceState(window.history.state, "", "/" + role + (id === "dashboard" ? "" : "#" + id));
    } catch {}
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  subs.forEach((f) => f());
}

const subscribe = (f: () => void) => {
  const onHash = () => {
    const role = window.location.pathname.slice(1) as RoleKey;
    if (role in DESK_MENU) views[role] = fromHash(role) ?? "dashboard";
    f();
  };
  subs.add(f);
  window.addEventListener("hashchange", onHash);
  return () => {
    subs.delete(f);
    window.removeEventListener("hashchange", onHash);
  };
};

/** The screen currently open on a desk ("dashboard" by default). */
export function useDeskView(role: RoleKey | undefined): string {
  return useSyncExternalStore(
    subscribe,
    () => (role ? (views[role] ?? fromHash(role) ?? "dashboard") : "dashboard"),
    () => "dashboard",
  );
}
