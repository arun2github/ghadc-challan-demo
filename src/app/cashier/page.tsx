"use client";

import { useState } from "react";
import { FileText, Lock, Plus, Printer, Trash2, Upload, Wallet } from "lucide-react";
import { useApp } from "@/lib/store";
import { useRecord } from "@/components/RecordView";
import { DeskDashboard } from "@/components/DeskDashboard";
import { screenOf, useDeskView } from "@/lib/deskNav";
import { digits, dmy, inr, nowHM } from "@/lib/format";
import { BANKS, CN, COUNTERS } from "@/lib/masters";
import { closedDay, ctr, log, paidAt, sum } from "@/lib/sel";
import { OrgHead, PrintSheet } from "@/components/ChallanSheet";
import { Badge, Button, Card, Confirm, ConfirmState, Field, Input, Kpi, Modal, Msg, PageHeader, Select, Table, td, tdR, tfoot, th, thR } from "@/components/ui";

type DpLine = { bank: string; slip: string; amt: string; file: string; url: string };
const dpBlank = (): DpLine => ({ bank: BANKS[0], slip: "", amt: "", file: "", url: "" });

export default function CashierPage() {
  const { s, mutate, toast } = useApp();
  const rec = useRecord();
  const d = s.today;
  const shut = closedDay(s, d);
  const dep = s.dep[d];
  const screen = useDeskView("cashier");
  const [recv, setRecv] = useState<string | null>(null);
  const [rep, setRep] = useState(false);
  const [confirm, setConfirm] = useState<ConfirmState>(null);

  const R = COUNTERS.map((k) => { const l = paidAt(s, d, k); return { k, cl: ctr(s, d, k).closed, n: l.length, t: sum(l), h: s.hand[d + "|" + k] }; });
  const all = R.every((r) => r.cl && r.h);
  const acc = R.reduce((a, r) => a + (r.h ? r.h.counted : 0), 0);
  const sys = R.reduce((a, r) => a + r.t, 0);
  const unpaid = s.challans.filter((c) => c.date === d && c.status === "Unpaid").length;

  function closeDay() {
    setConfirm({
      msg: <>Close the business day? <b>{unpaid} unpaid challan{unpaid === 1 ? "" : "s"}</b> will lapse and departments can no longer generate challans for today.</>,
      label: "Close day",
      danger: true,
      onYes: () => {
        mutate((x) => { x.days[x.today] = { closed: true, at: nowHM() }; log(x, "Cashier", `Closed the day; ${unpaid} challans lapsed`); });
        toast("Day closed. Record the bank deposit next.");
      },
    });
  }

  const reportTables = (
    <>
          <Table>
            <thead><tr><th className={th}>Counter</th><th className={thR}>Challans</th><th className={thR}>System (₹)</th><th className={thR}>Received (₹)</th><th className={thR}>Diff (₹)</th><th className={th}>Remarks</th></tr></thead>
            <tbody>
              {R.map((r) => (
                <tr key={r.k}><td className={td}>{CN[r.k]}</td><td className={tdR}>{r.n}</td><td className={tdR}>{inr(r.t)}</td><td className={tdR}>{r.h ? inr(r.h.counted) : "—"}</td><td className={tdR}>{r.h ? inr(r.h.var) : "—"}</td><td className={td}>{r.h?.rm}</td></tr>
              ))}
            </tbody>
            <tfoot className={tfoot}><tr><td className={td}>Total</td><td className={tdR}>{R.reduce((a, r) => a + r.n, 0)}</td><td className={tdR}>{inr(sys)}</td><td className={tdR}>{inr(acc)}</td><td className={tdR}>{inr(acc - sys)}</td><td className={td}></td></tr></tfoot>
          </Table>
          {dep ? (
            <div className="mt-4">
              <Table>
                <thead><tr><th className={th}>Bank deposit · {dmy(dep.date)}</th><th className={th}>Slip no.</th><th className={thR}>Amount (₹)</th></tr></thead>
                <tbody>{dep.lines.map((x, i) => <tr key={i}><td className={td}>{x.bank}</td><td className={td}>{x.slip}</td><td className={tdR}>{inr(x.amount)}</td></tr>)}</tbody>
                <tfoot className={tfoot}><tr><td className={td} colSpan={2}>Total deposited</td><td className={tdR}>{inr(dep.amount)}</td></tr></tfoot>
              </Table>
            </div>
          ) : (
            <p className="mt-3 text-sm">Bank deposit: —</p>
          )}
    </>
  );

  return (
    <>
      <PageHeader
        icon={<Wallet size={22} />}
        title={screen === "dashboard" ? "Cashier" : screenOf("cashier", screen).label}
        sub={<>Cash hand-over, day close and bank deposit · {dmy(d)}</>}
        actions={<Button variant="outline" onClick={() => setRep(true)}><FileText size={15} /> Daily collection report</Button>}
      />

      {screen === "dashboard" && <DeskDashboard role="cashier" />}

      {screen === "counters" && (
      <Card title="Receive cash from counters" actions={<span className="text-xs text-slate-500">A counter must be closed by its teller first</span>}>
        <Table>
          <thead>
            <tr><th className={th}>Counter</th><th className={th}>Status</th><th className={thR}>Challans</th><th className={thR}>As per system (₹)</th><th className={thR}>Cash received (₹)</th><th className={thR}>Difference (₹)</th><th className={thR}>Action</th></tr>
          </thead>
          <tbody>
            {R.map((r) => (
              <tr key={r.k} {...rec({ kind: "info", eyebrow: `Cash counter · ${dmy(d)}`, title: CN[r.k], badge: r.cl ? "Closed" : "Open", rows: [["Challans paid", r.n], ["As per system", `₹${inr(r.t)}`], ["Cash received", r.h ? `₹${inr(r.h.counted)} at ${r.h.at}` : "Not yet"], ["Copy 1 slips", r.h ? `${r.h.copies} of ${r.h.n}` : "—"], ["Difference", r.h ? `₹${inr(r.h.var)}` : "—"], ["Remarks", r.h?.rm || "—"]], challans: paidAt(s, d, r.k).map((c) => c.no) }, CN[r.k])}>
                <td className={td + " font-medium"}>{CN[r.k]}</td>
                <td className={td}><Badge s={r.cl ? "Closed" : "Open"} /></td>
                <td className={tdR}>{r.n}</td>
                <td className={tdR}>{inr(r.t)}</td>
                <td className={tdR}>{r.h ? inr(r.h.counted) : "—"}</td>
                <td className={tdR}>{r.h ? (r.h.var ? <span className="font-semibold text-red-700">{inr(r.h.var)}</span> : "0.00") : "—"}</td>
                <td className={td + " text-right"}>
                  {r.h ? <Badge s="Received" /> : r.cl ? <Button size="sm" onClick={() => setRecv(r.k)}>Receive cash</Button> : <span className="text-xs text-slate-500">Teller still open</span>}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className={tfoot}>
            <tr><td className={td} colSpan={3}>Total</td><td className={tdR}>{inr(sys)}</td><td className={tdR}>{inr(acc)}</td><td className={tdR}>{all ? inr(acc - sys) : ""}</td><td className={td}></td></tr>
          </tfoot>
        </Table>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {shut ? (
            <Msg kind="ok">Day closed at {s.days[d].at}</Msg>
          ) : (
            <>
              <Button disabled={!all} onClick={closeDay}><Lock size={15} /> Close day</Button>
              {!all && <span className="text-sm text-slate-500">Receive cash from all counters to close the day.</span>}
            </>
          )}
        </div>
      </Card>
      )}

      {screen === "deposit" && (
      <Card title="Bank deposit">
        {!shut ? (
          <p className="text-sm text-slate-500">Available after the day is closed.</p>
        ) : dep ? (
          <Table>
            <thead><tr><th className={th}>Bank</th><th className={th}>Deposit slip no.</th><th className={th}>Deposit slip</th><th className={thR}>Amount (₹)</th></tr></thead>
            <tbody>
              {dep.lines.map((x, i) => (
                <tr key={i}><td className={td}>{x.bank}</td><td className={td}>{x.slip}</td><td className={td}><span className="inline-flex items-center gap-1 text-navy-600"><FileText size={14} /> {x.file}</span></td><td className={tdR}>{inr(x.amount)}</td></tr>
              ))}
            </tbody>
            <tfoot className={tfoot}><tr><td className={td} colSpan={3}>Total · deposited on {dmy(dep.date)}</td><td className={tdR}>{inr(dep.amount)}</td></tr></tfoot>
          </Table>
        ) : (
          <DepositForm acc={acc} />
        )}
      </Card>
      )}

      {screen === "report" && (
        <Card title={`Daily collection report · ${dmy(d)}`} actions={<Button variant="outline" onClick={() => setRep(true)}><Printer size={15} /> Print</Button>}>
          {reportTables}
        </Card>
      )}

      <ReceiveModal key={recv ?? "none"} k={recv} onClose={() => setRecv(null)} />

      <Modal open={rep} onClose={() => setRep(false)} wide title="Daily collection report" footer={<><Button variant="outline" onClick={() => setRep(false)}>Close</Button><Button onClick={() => window.print()}><Printer size={15} /> Print</Button></>}>
        <PrintSheet>
          <OrgHead title={`Daily Collection Report · ${dmy(d)}`} />
          {reportTables}
          <div className="mt-12 flex justify-between text-[13px]"><div>Cashier<br />______________</div><div className="text-right">Accountant<br />______________</div></div>
        </PrintSheet>
      </Modal>

      <Confirm state={confirm} onClose={() => setConfirm(null)} />
    </>
  );
}

function ReceiveModal({ k, onClose }: { k: string | null; onClose: () => void }) {
  const { s, mutate, toast } = useApp();
  const [cp, setCp] = useState("");
  const [ca, setCa] = useState("");
  const [rm, setRm] = useState("");
  const [e, setE] = useState("");
  const l = k ? paidAt(s, s.today, k) : [];
  const t = sum(l);
  const v = ca === "" ? null : +ca - t;
  function accept() {
    if (cp === "") return setE("Enter Copy 1 count");
    if (ca === "") return setE("Enter cash counted");
    const n = l.length;
    if ((+ca !== t || +cp !== n) && !rm.trim())
      return setE(`${+cp !== n ? `Copy 1 count (${cp}) differs from system (${n}). ` : ""}${+ca !== t ? `Cash is ${+ca < t ? "short" : "excess"} by ₹${inr(Math.abs(+ca - t))}. ` : ""}Enter remarks to continue.`);
    mutate((d) => {
      d.hand[d.today + "|" + k] = { n, sys: t, copies: +cp, counted: +ca, var: +ca - t, rm: rm.trim(), at: nowHM() };
      log(d, "Cashier", `Received ${CN[k!]} ₹${inr(+ca)}${+ca !== t ? ` (diff ₹${inr(+ca - t)})` : ""}${+cp !== n ? ` · Copy 1: ${cp} of ${n}` : ""}`);
    });
    onClose();
    toast(`${CN[k!]} cash received`);
  }
  return (
    <Modal open={!!k} onClose={onClose} title={k ? `${CN[k]} · receive cash` : ""} footer={<><Button variant="outline" onClick={onClose}>Back</Button><Button onClick={accept}>Accept</Button></>}>
      <div className="grid grid-cols-2 gap-3">
        <Kpi label="Challans" value={l.length} />
        <Kpi tone="navy" label="As per system" value={`₹${inr(t)}`} />
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Field label="Copy 1 received (nos.)" htmlFor="cc"><Input id="cc" className="num" inputMode="numeric" value={cp} onChange={(x) => setCp(digits(x.target.value))} /></Field>
        <Field label="Cash counted (₹)" htmlFor="ca"><Input id="ca" className="num" inputMode="numeric" value={ca} onChange={(x) => setCa(digits(x.target.value))} /></Field>
      </div>
      <div className="mt-2 flex flex-wrap gap-2 text-xs">
        <button type="button" className="cursor-pointer font-medium text-navy-600 hover:underline" onClick={() => { setCp(String(l.length)); setCa(String(t)); }}>Demo: fill matching values</button>
        <span className="text-slate-400">·</span>
        <button type="button" className="cursor-pointer font-medium text-navy-600 hover:underline" onClick={() => { setCp(String(l.length)); setCa(String(Math.max(0, t - 100))); }}>Demo: ₹100 short</button>
      </div>
      {v !== null && <Msg kind={v === 0 ? "ok" : "bad"} className="mt-3">{v === 0 ? "Cash matches the system" : `${v < 0 ? "Short" : "Excess"} ₹${inr(Math.abs(v))}`}</Msg>}
      <Field label="Remarks (required if any difference)" htmlFor="crm" className="mt-3"><Input id="crm" value={rm} onChange={(x) => setRm(x.target.value)} /></Field>
      {e && <Msg kind="bad" className="mt-3">{e}</Msg>}
    </Modal>
  );
}

function DepositForm({ acc }: { acc: number }) {
  const { s, mutate, toast } = useApp();
  const [date, setDate] = useState(s.today);
  const [L, setL] = useState<DpLine[]>([dpBlank()]);
  const [e, setE] = useState("");
  const tot = L.reduce((a, x) => a + (+x.amt || 0), 0);
  const v = tot - acc;
  const upd = (i: number, p: Partial<DpLine>) => setL((l) => l.map((x, j) => (j === i ? { ...x, ...p } : x)));

  function save() {
    const m: string[] = [];
    if (L.some((x) => !x.slip.trim())) m.push("slip no.");
    if (L.some((x) => !(+x.amt > 0))) m.push("amount");
    if (L.some((x) => !x.file)) m.push("deposit slip upload");
    if (m.length) return setE(`Enter ${m.join(", ")} for each bank`);
    if (tot !== acc) return setE(`Total deposit must equal cash received (₹${inr(acc)})`);
    mutate((d) => {
      d.dep[d.today] = { lines: L.map((x) => ({ bank: x.bank, slip: x.slip.trim(), amount: +x.amt, file: x.file })), amount: tot, date: date || d.today };
      log(d, "Cashier", `Bank deposit ₹${inr(tot)} · ${L.length} bank${L.length > 1 ? "s" : ""}`, L.map((x) => x.slip.trim()).join(", "));
    });
    toast("Bank deposit saved");
  }

  return (
    <div>
      <Field label="Date of deposit" htmlFor="dd" className="max-w-[200px]"><Input id="dd" type="date" value={date} onChange={(x) => setDate(x.target.value)} /></Field>
      <div className="mt-4 space-y-3">
        {L.map((x, i) => (
          <div key={i} className="grid items-end gap-3 rounded-md border border-slate-200 p-3 md:grid-cols-[1.2fr_1fr_0.8fr_1.3fr_auto]">
            <Field label="Bank" htmlFor={"b" + i}><Select id={"b" + i} value={x.bank} onChange={(ev) => upd(i, { bank: ev.target.value })}>{BANKS.map((b) => <option key={b}>{b}</option>)}</Select></Field>
            <Field label="Deposit slip no." htmlFor={"s" + i}><Input id={"s" + i} value={x.slip} onChange={(ev) => upd(i, { slip: ev.target.value })} /></Field>
            <Field label="Amount (₹)" htmlFor={"a" + i}><Input id={"a" + i} className="num" inputMode="numeric" value={x.amt} onChange={(ev) => upd(i, { amt: digits(ev.target.value) })} /></Field>
            <Field label="Deposit slip (scan)">
              <div className="flex h-10 min-w-0 items-center gap-2">
                <label className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-sm font-semibold text-navy-800 hover:bg-navy-50 focus-within:outline-2 focus-within:outline-navy-500">
                  <Upload size={14} /> {x.file ? "Change" : "Upload"}
                  <input type="file" accept="image/*,.pdf" className="sr-only" onChange={(ev) => { const f = ev.target.files?.[0]; if (f) { if (x.url) URL.revokeObjectURL(x.url); upd(i, { file: f.name, url: URL.createObjectURL(f) }); } }} />
                </label>
                {x.file && <a href={x.url} target="_blank" rel="noreferrer" className="truncate text-[13px] text-navy-600 hover:underline">{x.file}</a>}
              </div>
            </Field>
            <button type="button" aria-label="Remove bank" disabled={L.length < 2} onClick={() => setL((l) => l.filter((_, j) => j !== i))} className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-700 disabled:invisible">
              <Trash2 size={16} />
            </button>
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => setL((l) => [...l, dpBlank()])} className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-dashed border-navy-200 px-3 text-[13px] font-semibold text-navy-600 hover:bg-navy-50">
          <Plus size={14} /> Add bank
        </button>
        <button type="button" onClick={() => setL([{ bank: BANKS[0], slip: "DS-" + s.today.replace(/-/g, "").slice(2), amt: String(acc), file: "SBI_deposit_slip.pdf", url: "" }])} className="h-9 cursor-pointer px-2 text-[13px] font-medium text-navy-600 hover:underline">
          Demo: fill sample deposit
        </button>
      </div>
      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-3 rounded-md bg-navy-50 px-4 py-3">
        <span className="text-sm text-slate-600">
          Cash received ₹{inr(acc)} · {tot ? (v === 0 ? <b className="text-emerald-700">Matches</b> : <b className="text-red-700">{v < 0 ? "Short" : "Excess"} ₹{inr(Math.abs(v))}</b>) : "enter amounts"}
        </span>
        <span className="num text-xl font-semibold text-navy-800">₹{inr(tot)}</span>
      </div>
      {e && <Msg kind="bad" className="mt-3">{e}</Msg>}
      <div className="mt-4"><Button onClick={save}>Save deposit</Button></div>
    </div>
  );
}
