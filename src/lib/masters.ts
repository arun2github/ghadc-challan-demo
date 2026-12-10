import { fyLong, todayStr } from "./format";

export type Service = {
  code: string;
  dept: string;
  name: string;
  rate: number | null;
  hoa: string;
  ledger: string;
};

const MASTER: [string, [string, number?][]][] = [
  ["Judicial Department", [["Court Fee"], ["Copying Fee"], ["Process Fee"]]],
  ["Land Acquisition Branch", [["Application Fee"]]],
  ["Land and Revenue Department", [["Land Revenue"], ["Patta Fee"]]],
  ["Land Records Branch", [["Certified Copy of Records"], ["Mutation Fee"]]],
  ["Land Reforms Branch", [["Application Fee"]]],
  ["Market Department", [["Haat Toll Fee"], ["Haat Security Fee"], ["House Rent"], ["Stall Rent"]]],
  ["Relief & Rehabilitation Department", [["Application Fee"]]],
  ["Resettlement Branch", [["Application Fee"]]],
  ["Rural Administration Department", [["Certificate Fee"]]],
  ["Taxation Department", [["Professional Tax"], ["TNT Licence Fee"], ["TTL"]]],
  ["Water Works Department", [["Water Connection Fee"], ["Water Charges"]]],
  ["Civil Works Department", [["Tender Document Fee"], ["Earnest Money Deposit"]]],
  ["Development A/c", [["Development Receipt"]]],
  ["Finance Department", [["Miscellaneous Receipt"], ["Refund of Advance"]]],
  ["Forest Department", [["Forest Royalty"], ["Transit Pass Fee"]]],
  ["General Administration Department", [["Application / Form Fee"], ["RTI Fee", 10]]],
];

const GENERIC = ["Application Fee", "Late Fee / Penalty"];

export const SERVICES: Service[] = [];
export const OFF: Record<string, { id: string; name: string }> = {};
const OFFNAMES = ["S. Marak", "P. Sangma", "R. Momin", "J. Ch. Marak", "B. Sangma", "T. Arengh", "K. Marak", "D. Shira", "L. Sangma", "A. Momin", "M. Ch. Sangma", "G. Marak", "N. Rangsa", "E. Sangma", "F. Marak", "W. Momin"];

MASTER.forEach(([d, l], i) => {
  OFF[d] = { id: "AO-" + (1101 + i), name: OFFNAMES[i] };
  l.forEach(([n, r], j) => {
    const code = String((i + 1) * 100 + j + 1);
    SERVICES.push({
      code,
      dept: d,
      name: n,
      rate: r ?? null,
      hoa: "[HoA " + code + "]",
      ledger:
        GENERIC.includes(n) || n === "Certificate Fee"
          ? n + " – " + d.replace(/ (Department|Branch)$/, "")
          : n,
    });
  });
});

export const DEPTS = MASTER.map((m) => m[0]);
export const DISTRICTS = ["West Garo Hills", "South West Garo Hills", "North Garo Hills", "East Garo Hills", "South Garo Hills"];

export const curFY = () => fyLong(todayStr());
export const fyList = () => {
  const a = Number(curFY().slice(0, 4));
  const r: string[] = [];
  for (let y = 2024; y <= a + 1; y++) r.push(y + "–" + String(y + 1).slice(2));
  return r;
};

export const svc = (code: string) => SERVICES.find((s) => s.code === code)!;
export const svcBy = (dept: string, name: string) => SERVICES.find((s) => s.dept === dept && s.name === name)!.code;

export const COUNTERS = ["C1", "C2", "C3"] as const;
export type CounterId = (typeof COUNTERS)[number];
export const CN: Record<string, string> = { C1: "Counter 1", C2: "Counter 2", C3: "Counter 3" };

export const CANCEL_REASONS = ["Wrong amount", "Wrong payer details", "Wrong service / year", "Payer did not pay", "Duplicate challan", "Other"];
export const RF_REASONS = ["Excess amount charged", "Paid twice / duplicate payment", "Service not provided", "Wrong department / head", "Order of competent authority", "Other"];
export const BANKS = ["State Bank of India", "Axis Bank", "Meghalaya Rural Bank", "HDFC Bank", "ICICI Bank"];

export const ROLES = [
  { key: "department", label: "Department", user: "Assessing Officer", desc: "Generate challans, cancel unpaid ones, verify payments and raise refund requests." },
  { key: "teller", label: "Teller", user: "Cash Counter", desc: "Scan the challan at the office counter, collect cash and mark it paid." },
  { key: "cashier", label: "Cashier", user: "Head Cashier", desc: "Receive cash from counters, close the day and record the bank deposit." },
  { key: "accountant", label: "Accountant", user: "Accounts Branch", desc: "Reconcile collections, export Excel / Tally and pay approved refunds." },
  { key: "supervisor", label: "Supervisor", user: "Finance Officer", desc: "Approve or reject refunds, review exceptions, masters and the audit log." },
] as const;
export type RoleKey = (typeof ROLES)[number]["key"];
