import { fy, pad, prevWorkDay } from "./format";
import { COUNTERS, OFF, curFY, svc, svcBy } from "./masters";
import type { AppState, Challan } from "./types";

export type NewItem = { code: string; amt: number | string; year?: string } | { desc: string; amt: number | string };

/** Create a challan and push it into state (mutates). */
export function makeChallan(
  s: AppState,
  date: string,
  time: string,
  dept: string,
  items: NewItem[],
  payer: string,
  mobile: string,
  district: string,
  part: string,
): Challan {
  s.seq++;
  const m = items[0] as { code: string; year?: string };
  const v = svc(m.code);
  const yr = m.year || curFY();
  const it = items.map((x, i) =>
    i === 0
      ? { code: v.code, name: v.name, hoa: v.hoa, ledger: v.ledger, year: yr, amt: Number(x.amt) }
      : { name: (x as { desc: string }).desc, hoa: v.hoa, ledger: v.ledger, year: yr, amt: Number(x.amt), extra: true },
  );
  const c: Challan = {
    no: `GHADC/${fy(date)}/${pad(s.seq, 6)}`,
    seq: s.seq,
    date,
    time,
    dept,
    officer: OFF[dept],
    items: it,
    amt: it.reduce((a, x) => a + x.amt, 0),
    payer,
    mobile,
    district,
    part,
    status: "Unpaid",
    reprints: 0,
    cancel: null,
  };
  s.challans.push(c);
  return c;
}

/** Mark a challan paid at a counter (mutates). */
export function markPaid(s: AppState, c: Challan, time: string, k: string, tendered?: number) {
  const n = s.challans.filter((x) => x.status === "Paid" && x.counter === k && x.date === c.date).length + 1;
  c.status = "Paid";
  c.paidTime = time;
  c.counter = k;
  c.tendered = tendered ?? c.amt;
  c.txn = `${k}/${c.date.slice(8)}${c.date.slice(5, 7)}${c.date.slice(2, 4)}/${pad(n, 3)}`;
}

export function seed(today: string): AppState {
  const s: AppState = {
    today, seq: 118, rfseq: 0, challans: [], refunds: [], counters: {}, hand: {}, dep: {}, days: {}, batches: [], audit: [],
  };
  const Y = prevWorkDay(today);
  const I = (d: string, n: string, amt: number) => ({ code: svcBy(d, n), amt });
  const T = "Taxation Department", M = "Market Department", L = "Land Records Branch", F = "Forest Department",
    W = "Water Works Department", G = "General Administration Department", R = "Land and Revenue Department", WG = "West Garo Hills";
  let c: Challan;

  // ---- previous working day (fully closed, deposited and posted) ----
  c = makeChallan(s, Y, "10:08", T, [I(T, "Professional Tax", 2500)], "Rongram Traders", "9863012001", WG, "Enrolment no. PT/1182"); markPaid(s, c, "10:20", "C1");
  c = makeChallan(s, Y, "10:40", L, [I(L, "Mutation Fee", 1500)], "Salseng Ch. Marak", "9863012002", WG, "Plot 44/B, Rongkhon"); markPaid(s, c, "10:52", "C2");
  c = makeChallan(s, Y, "11:15", M, [I(M, "House Rent", 4000)], "Jenny R. Sangma", "9863012003", WG, "Super Market, Room 7"); markPaid(s, c, "11:21", "C1");
  c = makeChallan(s, Y, "12:30", F, [I(F, "Forest Royalty", 8400)], "Garo Hills Timber Co.", "9863012004", "East Garo Hills", "Royalty – previous month"); markPaid(s, c, "12:44", "C3");
  makeChallan(s, Y, "15:10", R, [I(R, "Land Revenue", 650)], "Bitchi Momin", "9863012006", "South West Garo Hills", "Rengsanggre");
  COUNTERS.forEach((k) => {
    s.counters[Y + "|" + k] = { closed: true, at: "16:05" };
    const l = s.challans.filter((x) => x.date === Y && x.counter === k);
    const t = l.reduce((a, x) => a + x.amt, 0);
    s.hand[Y + "|" + k] = { n: l.length, sys: t, copies: l.length, counted: t, var: 0, rm: "", at: "16:30" };
  });
  const yt = s.challans.filter((x) => x.date === Y && x.status === "Paid").reduce((a, x) => a + x.amt, 0);
  s.days[Y] = { closed: true, at: "16:40" };
  const y6 = Y.replace(/-/g, "").slice(2), a1 = 10000;
  s.dep[Y] = {
    lines: [
      { bank: "State Bank of India", slip: "DS-" + y6, amount: a1, file: "SBI_DS-" + y6 + ".pdf" },
      { bank: "Meghalaya Rural Bank", slip: "MRB-" + y6 + "-14", amount: yt - a1, file: "MRB_" + y6 + ".jpg" },
    ],
    amount: yt,
    date: Y,
  };
  s.batches.push({ date: Y, at: Y + " 17:10", posted: { on: Y, at: Y + " 17:25", n: s.challans.filter((x) => x.date === Y && x.status === "Paid").length + 2, by: "Accountant" } });

  // ---- today ----
  c = makeChallan(s, today, "10:05", T, [I(T, "Professional Tax", 2500), { desc: "Late fee (delayed payment)", amt: 250 }], "Tura Hardware Stores", "9863013001", WG, "Enrolment no. PT/0937"); markPaid(s, c, "10:14", "C1");
  c = makeChallan(s, today, "10:22", T, [I(T, "TNT Licence Fee", 3000)], "Nokrek Bakery", "9863013002", WG, "Licence no. TNT/551"); markPaid(s, c, "10:31", "C1", 3000);
  c = makeChallan(s, today, "10:40", M, [I(M, "Haat Toll Fee", 6000)], "Dakopgre Haat Lessee", "9863013003", WG, "Dakopgre Haat"); markPaid(s, c, "10:46", "C2");
  c = makeChallan(s, today, "11:02", L, [I(L, "Mutation Fee", 1500)], "Rakkhi D. Shira", "9863013004", WG, "Plot 12/A, Ringrey"); markPaid(s, c, "11:15", "C1", 2000);
  c = makeChallan(s, today, "11:30", F, [I(F, "Forest Royalty", 12000)], "Balpakram Wood Works", "9863013005", "South Garo Hills", "Royalty – current month"); markPaid(s, c, "11:41", "C3");
  c = makeChallan(s, today, "12:10", M, [I(M, "Haat Security Fee", 5000)], "Babadam Haat Lessee", "9863013006", "South West Garo Hills", "Babadam Haat"); markPaid(s, c, "12:18", "C3");
  c = makeChallan(s, today, "12:35", W, [I(W, "Water Charges", 850)], "Hotel Sundare", "9863013007", WG, "Connection no. WW/220"); markPaid(s, c, "12:41", "C1", 1000);
  makeChallan(s, today, "13:05", R, [I(R, "Land Revenue", 850)], "Wilson R. Marak", "9863013008", "North Garo Hills", "Matchakolgre");
  c = makeChallan(s, today, "13:20", T, [I(T, "TNT Licence Fee", 2000)], "Daribokgre Stores", "9863013009", WG, "Licence no. TNT/604");
  c.status = "Cancelled";
  c.cancel = { reason: "Wrong amount", rm: "Fee is ₹2,500 for this category; reissued", at: "13:24", by: OFF[T] };
  makeChallan(s, today, "13:26", T, [I(T, "TNT Licence Fee", 2500)], "Daribokgre Stores", "9863013009", WG, "Licence no. TNT/604");
  makeChallan(s, today, "14:02", G, [I(G, "Application / Form Fee", 200)], "Sengrak Youth Club", "9863013010", WG, "Hall booking application");
  COUNTERS.forEach((k) => (s.counters[today + "|" + k] = { closed: false }));

  // ---- refunds in different stages of approval ----
  const jenny = s.challans.find((z) => z.payer === "Jenny R. Sangma")!;
  const rong = s.challans.find((z) => z.payer === "Rongram Traders")!;
  const sal = s.challans.find((z) => z.payer === "Salseng Ch. Marak")!;
  const pf = "RF/" + fy(today) + "/";
  s.refunds.push(
    { id: pf + "0001", no: jenny.no, dept: jenny.dept, payer: jenny.payer, amt: 1000, reason: "Excess amount charged", rm: "Rent is ₹3,000 per month; ₹1,000 collected in excess", by: jenny.officer.id, at: today + " 12:05", state: "Requested" },
    { id: pf + "0002", no: rong.no, dept: rong.dept, payer: rong.payer, amt: 500, reason: "Paid twice / duplicate payment", rm: "Late fee paid separately on earlier challan", by: rong.officer.id, at: Y + " 15:40", state: "Approved", dec: today + " 10:15", decRm: "Verified with register" },
    { id: pf + "0003", no: sal.no, dept: sal.dept, payer: sal.payer, amt: 1500, reason: "Service not provided", rm: "Applicant withdrew mutation request", by: sal.officer.id, at: Y + " 16:10", state: "Rejected", dec: today + " 10:20", decRm: "Fee is non-refundable once file is opened" },
  );
  s.rfseq = 3;

  s.audit = [
    { date: today, ts: "13:24", user: "Officer " + OFF[T].id, action: "Cancelled – Wrong amount", ref: s.challans.find((x) => x.status === "Cancelled")!.no },
    { date: today, ts: "12:05", user: "Officer " + jenny.officer.id, action: "Refund requested ₹1,000.00", ref: pf + "0001" },
    { date: today, ts: "10:20", user: "Finance Officer", action: "Rejected refund ₹1,500.00", ref: pf + "0003" },
    { date: today, ts: "10:15", user: "Finance Officer", action: "Approved refund ₹500.00", ref: pf + "0002" },
  ];
  return s;
}
