import { dmy, inr, nowHM } from "./format";
import { CN } from "./masters";
import type { AppState, Challan } from "./types";

export const sum = (l: { amt: number }[]) => l.reduce((a, c) => a + c.amt, 0);

export function findChallan(s: AppState, q: string) {
  q = String(q || "").trim().toUpperCase();
  if (!q) return undefined;
  if (/^\d+$/.test(q)) return s.challans.find((c) => c.seq === Number(q));
  return s.challans.find((c) => c.no.toUpperCase() === q);
}

export const closedDay = (s: AppState, d: string) => !!s.days[d]?.closed;
export const ctr = (s: AppState, d: string, k: string) => s.counters[d + "|" + k] || { closed: false };
export const paidAt = (s: AppState, d: string, k?: string) =>
  s.challans.filter((c) => c.status === "Paid" && c.date === d && (!k || c.counter === k));
export const lapsed = (s: AppState, c: Challan) => c.status === "Unpaid" && (c.date < s.today || closedDay(s, c.date));
export const payable = (s: AppState, c: Challan) => c.status === "Unpaid" && !lapsed(s, c);
export const displayStatus = (s: AppState, c: Challan) => (lapsed(s, c) ? "Lapsed" : c.status === "Unpaid" ? "Not paid" : c.status);
export const refunded = (s: AppState, no: string) =>
  s.refunds.filter((r) => r.no === no && r.state !== "Rejected").reduce((a, r) => a + r.amt, 0);
export const svcSum = (c: Challan) => c.items.map((x) => x.name).join(" + ");

export function log(s: AppState, user: string, action: string, ref = "") {
  s.audit.unshift({ date: s.today, ts: nowHM(), user, action, ref });
}

export type Exception = { d: string; t: string; x: string; sev: "high" | "mid" };
/** Everything the Supervisor should look at: cancellations, reprints, short hand-overs, cash differences, unposted Tally files, missing deposits. */
export function exceptions(s: AppState): Exception[] {
  const ex: Exception[] = [];
  s.challans.filter((c) => c.status === "Cancelled").forEach((c) => ex.push({ d: dmy(c.date), t: "Cancelled", x: `${c.no} · ₹${inr(c.amt)} · ${c.cancel!.reason} · ${c.cancel!.rm} · by ${c.cancel!.by.id}`, sev: "mid" }));
  s.challans.filter((c) => c.reprints).forEach((c) => ex.push({ d: dmy(c.date), t: "Reprinted", x: `${c.no} · ${c.reprints}× · ${c.officer.id}`, sev: "mid" }));
  Object.entries(s.hand).filter(([, h]) => h.copies !== h.n).forEach(([k, h]) => ex.push({ d: dmy(k.split("|")[0]), t: "Copy 1 short", x: `${CN[k.split("|")[1]]} · ${h.copies} of ${h.n} received · ${h.rm}`, sev: "high" }));
  Object.entries(s.hand).filter(([, h]) => h.var).forEach(([k, h]) => ex.push({ d: dmy(k.split("|")[0]), t: "Cash difference", x: `${CN[k.split("|")[1]]} · ₹${inr(h.var)} · ${h.rm}`, sev: "high" }));
  s.batches.filter((b) => !b.posted).forEach((b) => ex.push({ d: dmy(b.date), t: "Tally not confirmed", x: `File downloaded ${b.at} · posting not confirmed`, sev: "mid" }));
  Object.keys(s.days).filter((d) => !s.dep[d]).forEach((d) => ex.push({ d: dmy(d), t: "Deposit pending", x: "Day closed, bank deposit not entered", sev: "high" }));
  return ex;
}
