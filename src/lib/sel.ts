import { nowHM } from "./format";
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
