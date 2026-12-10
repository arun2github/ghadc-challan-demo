import { dmy } from "./format";
import { BANKS, CN, SERVICES } from "./masters";
import { displayStatus, findChallan } from "./sel";
import type { AppState } from "./types";

const esc = (s: string) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export const tallyCount = (s: AppState, d: string) =>
  s.challans.filter((c) => c.date === d && c.status === "Paid").length +
  s.refunds.filter((r) => r.state === "Refunded" && r.paidDate === d).length +
  (s.dep[d] ? s.dep[d].lines.length : 0);

const COMPANY = "Garo Hills Autonomous District Council";
/** Tally groups the ledgers are created under. Change here if the council's chart of accounts differs. */
export const INCOME_GROUP = "Direct Incomes";
export const BANK_GROUP = "Bank Accounts";

const envelope = (report: string, msgs: string[]) =>
  `<ENVELOPE>\n <HEADER><TALLYREQUEST>Import Data</TALLYREQUEST></HEADER>\n <BODY>\n  <IMPORTDATA>\n   <REQUESTDESC><REPORTNAME>${report}</REPORTNAME><STATICVARIABLES><SVCURRENTCOMPANY>${COMPANY}</SVCURRENTCOMPANY></STATICVARIABLES></REQUESTDESC>\n   <REQUESTDATA>\n${msgs.join("\n")}\n   </REQUESTDATA>\n  </IMPORTDATA>\n </BODY>\n</ENVELOPE>`;

/** Voucher XML blocks (Receipt / Payment / Contra) for one business day. */
function dayVouchers(s: AppState, d: string): string[] {
  const P = s.challans.filter((c) => c.date === d && c.status === "Paid");
  const dep = s.dep[d];
  const dt = d.replace(/-/g, "");
  const L = (n: string, pos: boolean, a: number) =>
    `     <ALLLEDGERENTRIES.LIST><LEDGERNAME>${esc(n)}</LEDGERNAME><ISDEEMEDPOSITIVE>${pos ? "Yes" : "No"}</ISDEEMEDPOSITIVE><AMOUNT>${pos ? "-" : ""}${a.toFixed(2)}</AMOUNT></ALLLEDGERENTRIES.LIST>`;
  const V = (type: string, no: string, date: string, nar: string, lines: string) =>
    `   <TALLYMESSAGE xmlns:UDF="TallyUDF">\n    <VOUCHER VCHTYPE="${type}" ACTION="Create">\n     <DATE>${date}</DATE><VOUCHERTYPENAME>${type}</VOUCHERTYPENAME><VOUCHERNUMBER>${no}</VOUCHERNUMBER>\n     <NARRATION>${esc(nar)}</NARRATION>\n${lines}\n    </VOUCHER>\n   </TALLYMESSAGE>`;
  const v: string[] = P.map((c) => {
    const g: Record<string, number> = {};
    c.items.forEach((x) => (g[x.ledger] = (g[x.ledger] || 0) + x.amt));
    return V("Receipt", c.no, dt, `${c.payer} | ${c.part} | Officer ${c.officer.id} | ` + c.items.map((x) => x.name + " " + x.year).join(", "),
      Object.entries(g).map(([l, a]) => L(l, false, a)).join("\n") + "\n" + L("Cash", true, c.amt));
  });
  s.refunds.filter((r) => r.state === "Refunded" && r.paidDate === d).forEach((r) => {
    const c = findChallan(s, r.no)!;
    v.push(V("Payment", r.id, dt, `Refund | ${c.payer} | Challan ${c.no} | ${r.reason}`,
      L(r.mode === "Cash" ? "Cash" : "State Bank of India, Tura", false, r.amt) + "\n" + L(c.items[0].ledger, true, r.amt)));
  });
  if (dep)
    dep.lines.forEach((x, i, a) => {
      const bl = /, Tura$/.test(x.bank) ? x.bank : x.bank + ", Tura";
      v.push(V("Contra", "DEP/" + dt + (a.length > 1 ? "/" + (i + 1) : ""), dep.date.replace(/-/g, ""), "Cash deposited | " + x.bank + " | Slip " + x.slip,
        L("Cash", false, x.amount) + "\n" + L(bl, true, x.amount)));
    });
  return v;
}

/** Vouchers for one business day (Gateway of Tally › Import › Vouchers). */
export const tallyXml = (s: AppState, d: string) => envelope("Vouchers", dayVouchers(s, d));

/** Vouchers for several business days in one file, oldest first. */
export const tallyRangeXml = (s: AppState, days: string[]) => envelope("Vouchers", [...days].sort().flatMap((d) => dayVouchers(s, d)));

/** Every ledger the voucher files use, with its Tally group. "Cash" is built into Tally and is left out. */
export function tallyLedgers(s: AppState) {
  const m = new Map<string, string>();
  SERVICES.forEach((x) => m.set(x.ledger, INCOME_GROUP));
  s.challans.forEach((c) => c.items.forEach((x) => m.set(x.ledger, INCOME_GROUP)));
  BANKS.forEach((b) => m.set(b + ", Tura", BANK_GROUP));
  Object.values(s.dep).forEach((dp) => dp.lines.forEach((x) => m.set(/, Tura$/.test(x.bank) ? x.bank : x.bank + ", Tura", BANK_GROUP)));
  return [...m].map(([name, group]) => ({ name, group })).sort((a, b) => a.group.localeCompare(b.group) || a.name.localeCompare(b.name));
}

/** Ledger masters to import once before the first voucher file (Import › Masters). */
export const tallyMastersXml = (s: AppState) =>
  envelope(
    "All Masters",
    tallyLedgers(s).map(
      (l) =>
        `   <TALLYMESSAGE xmlns:UDF="TallyUDF">\n    <LEDGER NAME="${esc(l.name)}" ACTION="Create">\n     <NAME.LIST><NAME>${esc(l.name)}</NAME></NAME.LIST>\n     <PARENT>${esc(l.group)}</PARENT><ISBILLWISEON>No</ISBILLWISEON><AFFECTSSTOCK>No</AFFECTSSTOCK>\n    </LEDGER>\n   </TALLYMESSAGE>`,
    ),
  );

export function registerCsv(s: AppState, d: string) {
  const q = (v: unknown) => '"' + String(v ?? "").replace(/"/g, '""') + '"';
  const r: unknown[][] = [["Challan No", "Date", "Time", "Department", "Officer ID", "Payer", "Mobile", "District", "Service", "Head of Account", "Tally Ledger", "Year", "Item Amount", "Challan Total", "Status", "Counter", "Paid Time", "Txn"]];
  s.challans.filter((c) => c.date === d).forEach((c) =>
    c.items.forEach((x) => r.push([c.no, dmy(c.date), c.time, c.dept, c.officer.id, c.payer, c.mobile, c.district, x.name, x.hoa, x.ledger, x.year, x.amt.toFixed(2), c.amt.toFixed(2), displayStatus(s, c), c.counter ? CN[c.counter] : "", c.paidTime || "", c.txn || ""])));
  return r.map((x) => x.map(q).join(",")).join("\n");
}

export function download(name: string, content: string, type: string) {
  const b = new Blob([content], { type });
  const u = URL.createObjectURL(b);
  const a = document.createElement("a");
  a.href = u;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 1000);
}
