export type Officer = { id: string; name: string };

export type Item = {
  code?: string;
  name: string;
  hoa: string;
  ledger: string;
  year: string;
  amt: number;
  extra?: boolean;
};

export type ChallanStatus = "Unpaid" | "Paid" | "Cancelled";

export type Challan = {
  no: string;
  seq: number;
  date: string; // yyyy-mm-dd
  time: string; // HH:mm
  dept: string;
  officer: Officer;
  items: Item[];
  amt: number;
  payer: string;
  mobile: string;
  district: string;
  part: string;
  status: ChallanStatus;
  reprints: number;
  cancel: { reason: string; rm: string; at: string; by: Officer } | null;
  paidTime?: string;
  counter?: string;
  txn?: string;
  tendered?: number;
};

export type RefundState = "Requested" | "Approved" | "Rejected" | "Refunded";

export type Refund = {
  id: string;
  no: string;
  dept: string;
  payer: string;
  amt: number;
  reason: string;
  rm: string;
  by: string;
  at: string;
  state: RefundState;
  dec?: string;
  decRm?: string;
  mode?: string;
  ref?: string;
  paidDate?: string;
};

export type Handover = {
  n: number;
  sys: number;
  copies: number;
  counted: number;
  var: number;
  rm: string;
  at: string;
};

export type DepLine = { bank: string; slip: string; amount: number; file: string };
export type Deposit = { lines: DepLine[]; amount: number; date: string };

export type Batch = {
  date: string;
  at: string;
  posted?: { on: string; at: string; n: number; by: string };
};

export type Audit = { date: string; ts: string; user: string; action: string; ref: string };

export type AppState = {
  today: string;
  seq: number;
  rfseq: number;
  challans: Challan[];
  refunds: Refund[];
  counters: Record<string, { closed: boolean; at?: string }>;
  hand: Record<string, Handover>;
  dep: Record<string, Deposit>;
  days: Record<string, { closed: boolean; at: string }>;
  batches: Batch[];
  audit: Audit[];
};
