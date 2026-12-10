"use client";

import { useRef, useState } from "react";
import { CheckCircle2, Lock, Printer, ScanLine, Store } from "lucide-react";
import { useApp } from "@/lib/store";
import { useRecord } from "@/components/RecordView";
import { DeskDashboard } from "@/components/DeskDashboard";
import { getDesk, setDesk } from "@/lib/session";
import { screenOf, useDeskView } from "@/lib/deskNav";
import { digits, dmy, inr, nowHM, words } from "@/lib/format";
import { CN, COUNTERS } from "@/lib/masters";
import { ctr, displayStatus, findChallan, log, paidAt, payable, sum } from "@/lib/sel";
import { markPaid } from "@/lib/seed";
import { ChallanSheet, OrgHead, PrintSheet } from "@/components/ChallanSheet";
import { Badge, Button, Card, Confirm, ConfirmState, Empty, Input, KV, Modal, Msg, PageHeader, Select, Table, td, tdR, tfoot, th, thR } from "@/components/ui";

export default function TellerPage() {
  const { s, mutate, toast } = useApp();
  const rec = useRecord();
  const screen = useDeskView("teller");
  const [k, setK] = useState<string>(() => getDesk()?.counter ?? "C1");
  const [q, setQ] = useState("");
  const [found, setFound] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const [cash, setCash] = useState("");
  const [cashErr, setCashErr] = useState("");
  const [done, setDone] = useState<string | null>(null);
  const [stmt, setStmt] = useState(false);
  const [receipt, setReceipt] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<ConfirmState>(null);
  const scanRef = useRef<HTMLInputElement>(null);

  const cl = ctr(s, s.today, k).closed;
  const l = paidAt(s, s.today, k);
  const c = found ? findChallan(s, found) : undefined;
  const tendered = +cash || 0;
  const change = c ? tendered - c.amt : 0;
  const sample = s.challans.find((x) => payable(s, x));

  function lookup(e: React.FormEvent) {
    e.preventDefault();
    setDone(null);
    setFound(null);
    setCash("");
    setCashErr("");
    const x = findChallan(s, q);
    if (!x) return setErr("Challan not found. Check the number or scan again.");
    if (x.status === "Paid") return setErr(`Already paid on ${dmy(x.date)} ${x.paidTime} at ${CN[x.counter!]} (Txn ${x.txn}).`);
    if (x.status === "Cancelled") return setErr("This challan was cancelled by the department. Do not collect cash.");
    if (!payable(s, x)) return setErr(`Lapsed – issued ${dmy(x.date)}. Payer needs a fresh challan from the department.`);
    setErr("");
    setFound(x.no);
  }

  function pay() {
    if (!c) return;
    if (!cash) return setCashErr("Enter the cash received from the payer");
    if (tendered < c.amt) return setCashErr(`Cash received is less than the challan amount (₹${inr(c.amt)})`);
    if (!payable(s, c) || cl) return;
    mutate((d) => {
      const x = findChallan(d, c.no)!;
      markPaid(d, x, nowHM(), k, tendered);
      log(d, "Teller, " + CN[k], "Received ₹" + inr(x.amt), x.no);
    });
    setDone(c.no);
    setFound(null);
    setQ("");
    setCash("");
    toast("Payment received");
    setTimeout(() => scanRef.current?.focus(), 50);
  }

  function closeCounter() {
    setConfirm({
      msg: <>Close <b>{CN[k]}</b> for today? No more payments can be received at this counter. Hand over the cash and Copy 1 slips to the Cashier.</>,
      label: "Close counter",
      onYes: () => {
        mutate((d) => {
          d.counters[d.today + "|" + k] = { closed: true, at: nowHM() };
          log(d, "Teller, " + CN[k], "Closed counter");
        });
        setFound(null);
        setDone(null);
        setStmt(true);
      },
    });
  }

  const doneC = done ? findChallan(s, done) : undefined;
  const rc = receipt ? findChallan(s, receipt) : undefined;

  return (
    <>
      <PageHeader
        icon={<Store size={22} />}
        title={screen === "dashboard" ? "Teller · Cash counter" : screenOf("teller", screen).label}
        sub={<span className="inline-flex flex-wrap items-center gap-2">{CN[k]} <Badge s={cl ? "Closed" : "Open"} /> <span>Cash only – collected at GHADC office, Tura</span></span>}
        actions={
          <>
            <Select aria-label="Counter" className="w-auto min-w-[150px]" value={k} onChange={(e) => { setK(e.target.value); setDesk({ role: "teller", counter: e.target.value }); setFound(null); setDone(null); setErr(""); }}>
              {COUNTERS.map((x) => <option key={x} value={x}>{CN[x]}</option>)}
            </Select>
            {cl ? (
              <Button variant="outline" onClick={() => setStmt(true)}><Printer size={15} /> Day-end statement</Button>
            ) : (
              <Button variant="outline" onClick={closeCounter}><Lock size={15} /> Close counter</Button>
            )}
          </>
        }
      />

      {screen === "dashboard" && <DeskDashboard role="teller" counter={k} />}

      <div className="grid items-start gap-5">
        {screen === "receive" && (
        <Card title="Receive payment" className="max-w-3xl">
          {cl ? (
            <Msg kind="info">This counter is closed for today.</Msg>
          ) : (
            <>
              <form onSubmit={lookup} className="flex gap-2">
                <div className="relative flex-1">
                  <ScanLine size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <Input ref={scanRef} autoFocus aria-label="Challan no." className="h-12 pl-10 text-base" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Scan QR or enter challan no." />
                </div>
                <Button type="submit" size="lg">Find</Button>
              </form>
              {sample && (
                <p className="mt-1.5 text-xs text-slate-500">
                  Demo: unpaid challan{" "}
                  <button type="button" onClick={() => setQ(sample.no)} className="cursor-pointer font-medium text-navy-600 underline-offset-2 hover:underline">{sample.no}</button>
                </p>
              )}
            </>
          )}
          {err && <Msg kind="bad" className="mt-3">{err}</Msg>}

          {doneC && (
            <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-4">
              <div className="flex flex-wrap items-start gap-3">
                <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-700" size={22} />
                <div className="min-w-0 flex-1 text-sm text-emerald-900">
                  <div className="font-semibold">Paid · {doneC.no}</div>
                  <div>
                    Txn {doneC.txn} · ₹{inr(doneC.amt)}
                    {doneC.tendered! > doneC.amt && <> · return change <b>₹{inr(doneC.tendered! - doneC.amt)}</b></>}
                  </div>
                  <div className="mt-1 text-emerald-800">Sign and seal both copies. Keep Copy 1, return Copy 2 to payer.</div>
                </div>
                <Button size="sm" variant="outline" onClick={() => setReceipt(doneC.no)}><Printer size={13} /> Paid copy</Button>
              </div>
            </div>
          )}

          {c && (
            <div className="mt-4 space-y-4">
              <KV rows={[["Challan", <b key="n">{c.no}</b>], ["Payer", <b key="p">{c.payer}</b>], ["Department", c.dept], ["Issued", `${dmy(c.date)} ${c.time}`]]} />
              <Table>
                <thead><tr><th className={th}>Description</th><th className={th}>Year</th><th className={thR}>₹</th></tr></thead>
                <tbody>{c.items.map((x, i) => <tr key={i}><td className={td}>{x.name}</td><td className={td}>{x.year}</td><td className={tdR}>{inr(x.amt)}</td></tr>)}</tbody>
              </Table>
              <div className="rounded-lg bg-navy-50 px-4 py-3">
                <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Collect in cash</div>
                <div className="num text-3xl font-semibold text-navy-800">₹{inr(c.amt)}</div>
                <div className="text-[13px] italic text-slate-600">{words(c.amt)}</div>
              </div>
              <form onSubmit={(e) => { e.preventDefault(); pay(); }}>
                <label htmlFor="cash" className="mb-1 block text-[13px] font-medium text-slate-700">Cash received (₹)</label>
                <div className="flex gap-2">
                  <Input id="cash" autoFocus className="num h-12 text-lg" inputMode="numeric" value={cash} onChange={(e) => { setCash(digits(e.target.value)); setCashErr(""); }} />
                  <Button type="submit" size="lg" variant="success">Mark paid</Button>
                </div>
                {cashErr ? (
                  <p className="mt-1.5 text-xs font-medium text-red-700">{cashErr}</p>
                ) : cash && change >= 0 ? (
                  <p className="mt-1.5 text-sm text-slate-600">Change to return: <b className="num text-navy-800">₹{inr(change)}</b></p>
                ) : null}
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {[c.amt, Math.ceil(c.amt / 500) * 500, Math.ceil(c.amt / 2000) * 2000].filter((v, i, a) => a.indexOf(v) === i).map((v) => (
                    <button key={v} type="button" onClick={() => { setCash(String(v)); setCashErr(""); }} className="num h-8 cursor-pointer rounded-md border border-slate-300 px-2.5 text-xs font-medium text-slate-700 hover:bg-navy-50">₹{inr(v)}</button>
                  ))}
                </div>
              </form>
            </div>
          )}
        </Card>
        )}

        {screen === "received" && (
        <Card title="Received today" actions={<span className="num text-sm font-semibold text-navy-800">₹{inr(sum(l))}</span>} bodyClass="p-3">
          <Table>
            <thead><tr><th className={th}>Time</th><th className={th}>Challan no.</th><th className={th}>Payer</th><th className={thR}>Amount (₹)</th></tr></thead>
            <tbody>
              {l.slice().reverse().map((x) => (
                <tr key={x.no} {...rec({ kind: "challan", no: x.no }, x.no)}>
                  <td className={td}>{x.paidTime}</td>
                  <td className={td + " whitespace-nowrap"}><button type="button" onClick={() => setReceipt(x.no)} className="cursor-pointer font-medium text-navy-600 hover:underline">{x.no}</button></td>
                  <td className={td}>{x.payer}<div className="text-xs text-slate-500">{x.dept}</div></td>
                  <td className={tdR}>{inr(x.amt)}</td>
                </tr>
              ))}
              {!l.length && <Empty cols={4}>No payments yet</Empty>}
            </tbody>
          </Table>
        </Card>
        )}
      </div>

      {/* Day-end statement */}
      <Modal open={stmt} onClose={() => setStmt(false)} wide title="Teller day-end statement" footer={<><Button variant="outline" onClick={() => setStmt(false)}>Close</Button><Button onClick={() => window.print()}><Printer size={15} /> Print</Button></>}>
        <PrintSheet>
          <OrgHead title="Teller Day-End Statement" sub={`${CN[k]} · ${dmy(s.today)} · closed ${ctr(s, s.today, k).at ?? "—"}`} />
          <Table>
            <thead><tr><th className={th}>#</th><th className={th}>Challan no.</th><th className={th}>Time</th><th className={th}>Payer</th><th className={th}>Department</th><th className={thR}>Amount (₹)</th></tr></thead>
            <tbody>
              {l.map((x, i) => (
                <tr key={x.no}><td className={td}>{i + 1}</td><td className={td + " whitespace-nowrap"}>{x.no}</td><td className={td}>{x.paidTime}</td><td className={td}>{x.payer}</td><td className={td}>{x.dept}</td><td className={tdR}>{inr(x.amt)}</td></tr>
              ))}
              {!l.length && <Empty cols={6}>No payments</Empty>}
            </tbody>
            <tfoot className={tfoot}><tr><td className={td} colSpan={5}>{l.length} challans</td><td className={tdR}>{inr(sum(l))}</td></tr></tfoot>
          </Table>
          <p className="mt-2 text-[13px] italic">{words(sum(l))}</p>
          <div className="mt-12 flex justify-between text-[13px]"><div>Teller<br />______________</div><div className="text-right">Received by Cashier<br />______________</div></div>
        </PrintSheet>
      </Modal>

      <Modal open={!!rc} onClose={() => setReceipt(null)} wide title={rc ? `${rc.no} · ${displayStatus(s, rc)}` : ""} footer={<><Button variant="outline" onClick={() => setReceipt(null)}>Close</Button><Button onClick={() => window.print()}><Printer size={15} /> Print</Button></>}>
        {rc && <ChallanSheet c={rc} />}
      </Modal>

      <Confirm state={confirm} onClose={() => setConfirm(null)} />
    </>
  );
}
