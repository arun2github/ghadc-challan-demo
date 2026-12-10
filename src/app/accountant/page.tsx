"use client";

import { useState } from "react";
import { Calculator, CheckCircle2, Download, FileSpreadsheet, FileText } from "lucide-react";
import { useApp } from "@/lib/store";
import { ChallanList } from "@/components/ChallanList";
import { useRecord } from "@/components/RecordView";
import { DeskDashboard } from "@/components/DeskDashboard";
import { screenOf, useDeskView } from "@/lib/deskNav";
import { dmy, inr, nowHM } from "@/lib/format";
import { CN, COUNTERS, DEPTS } from "@/lib/masters";
import { closedDay, displayStatus, log, sum, svcSum } from "@/lib/sel";
import { BANK_GROUP, INCOME_GROUP, download, registerCsv, tallyCount, tallyLedgers, tallyMastersXml, tallyRangeXml, tallyXml } from "@/lib/tally";
import { Badge, Button, Card, Confirm, ConfirmState, Empty, Field, Input, KV, Modal, Msg, PageHeader, Seg, Select, Table, td, tdR, tfoot, th, thR } from "@/components/ui";

type View = "list" | "hoa" | "dept" | "ao" | "rf";

export default function AccountantPage() {
  const { s, toast } = useApp();
  const openRow = useRecord();
  const dates = [...new Set(s.challans.map((c) => c.date))].sort().reverse();
  const screen = useDeskView("accountant");
  const [d, setD] = useState(dates[0]);
  const [st, setSt] = useState("All");
  const [dept, setDept] = useState("All");
  const [ld, setLd] = useState(""); // challan list date filter; "" = all dates
  const [v, setV] = useState<View>("list");
  const vv: View = screen === "refunds" ? "rf" : v === "rf" ? "list" : v;
  const [tally, setTally] = useState(false);
  const [post, setPost] = useState(false);
  const [rfPay, setRfPay] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<ConfirmState>(null);

  const all = s.challans.filter((c) => c.date === d);
  const P = all.filter((c) => c.status === "Paid");
  const U = all.filter((c) => c.status === "Unpaid");
  const C = all.filter((c) => c.status === "Cancelled");
  const rec = COUNTERS.every((k) => s.hand[d + "|" + k]) ? COUNTERS.reduce((a, k) => a + s.hand[d + "|" + k].counted, 0) : null;
  const dep = s.dep[d];
  const bt = s.batches.find((b) => b.date === d);
  const rows = s.challans
    .filter((c) => (!ld || c.date === ld) && (st === "All" || c.status === st) && (dept === "All" || c.dept === dept))
    .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  const approved = s.refunds.filter((r) => r.state === "Approved").length;
  const rfRows = s.refunds.filter((r) => r.state === "Approved" || r.state === "Refunded").slice().reverse();

  const g: Record<string, { hoa: string; ledger: string; n: number; t: number }> = {};
  P.forEach((c) => c.items.forEach((x) => { (g[x.hoa] ||= { hoa: x.hoa, ledger: x.ledger, n: 0, t: 0 }); g[x.hoa].n++; g[x.hoa].t += x.amt; }));

  const match = (a: number, b: number) => (a === b ? <Badge s="Matches" /> : <Badge s="Difference">{b < a ? "Short" : "Excess"} ₹{inr(Math.abs(b - a))}</Badge>);

  const recon = [
    { k: "Collected as per system", v: <b className="num text-lg text-navy-800">₹{inr(sum(P))}</b>, x: null },
    { k: "Cash received by cashier", v: rec === null ? <span className="text-slate-500">Pending</span> : <b className="num text-lg text-navy-800">₹{inr(rec)}</b>, x: rec === null ? null : match(sum(P), rec) },
    { k: "Deposited in bank", v: dep ? <b className="num text-lg text-navy-800">₹{inr(dep.amount)}</b> : <span className="text-slate-500">Pending</span>, x: dep && rec !== null ? match(rec, dep.amount) : null },
    {
      k: "Tally",
      v: bt?.posted ? <span className="inline-flex items-center gap-1 font-semibold text-emerald-700"><CheckCircle2 size={16} /> Posted</span> : bt ? <Badge s="Pending">File downloaded</Badge> : <span className="text-slate-500">Not posted</span>,
      x: bt?.posted ? <span className="text-xs text-slate-500">on {dmy(bt.posted.on)} · {bt.posted.n} vouchers</span> : bt ? <Button size="sm" onClick={() => setPost(true)}>Confirm posted</Button> : null,
    },
  ];

  return (
    <>
      <PageHeader
        icon={<Calculator size={22} />}
        title={screen === "dashboard" ? "Accountant" : screenOf("accountant", screen).label}
        sub={<>Reconciliation, reports and Tally posting · collections for {dmy(d)}</>}
        actions={
          <>
            <Select aria-label="Business date" className="w-auto min-w-[170px]" value={d} onChange={(e) => setD(e.target.value)}>
              {dates.map((x) => <option key={x} value={x}>{dmy(x)}{x === s.today ? " (today)" : ""}</option>)}
            </Select>
            <Button variant="outline" onClick={() => { download(`GHADC_Challans_${d.replace(/-/g, "")}.csv`, registerCsv(s, d), "text/csv"); toast("Challan register downloaded"); }}>
              <FileSpreadsheet size={15} /> Excel
            </Button>
            <Button onClick={() => setTally(true)}><FileText size={15} /> Tally export</Button>
          </>
        }
      />

      {screen === "dashboard" && <DeskDashboard role="accountant" date={d} />}

      {screen === "reconcile" && (
      <>
      <Card title={`Reconciliation · ${dmy(d)}`} className="mb-5" bodyClass="p-0">
        <div className="grid divide-y divide-slate-100 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
          {recon.map((c) => (
            <div key={c.k} className="px-5 py-4">
              <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{c.k}</div>
              <div className="mt-1 min-h-7">{c.v}</div>
              <div className="mt-1.5 min-h-8">{c.x}</div>
            </div>
          ))}
        </div>
      </Card>
      <ChallanList base={s.challans} />
      </>
      )}

      {(screen === "reports" || screen === "refunds") && (
      <Card
        title={screen === "refunds" ? `Refund payments${approved ? ` · ${approved} to pay` : ""}` : <Seg value={vv} onChange={setV} items={[{ v: "list", label: "Challans" }, { v: "hoa", label: "Head-wise" }, { v: "dept", label: "Department-wise" }, { v: "ao", label: "AO-wise" }]} />}
        actions={
          vv === "list" && (
            <>
              <div className="flex items-center gap-1.5">
                <Input type="date" aria-label="Filter by date" className="w-auto min-w-[150px]" value={ld} min={dates[dates.length - 1]} max={dates[0]} onChange={(e) => setLd(e.target.value)} />
                {ld && <Button size="sm" variant="outline" onClick={() => setLd("")}>All dates</Button>}
              </div>
              <Select aria-label="Status filter" className="w-auto min-w-[130px]" value={st} onChange={(e) => setSt(e.target.value)}>
                {["All", "Paid", "Unpaid", "Cancelled"].map((x) => <option key={x} value={x}>{x === "Unpaid" ? "Not paid" : x === "All" ? "All status" : x}</option>)}
              </Select>
              <Select aria-label="Department filter" className="w-auto min-w-[200px]" value={dept} onChange={(e) => setDept(e.target.value)}>
                <option value="All">All departments</option>
                {DEPTS.map((x) => <option key={x}>{x}</option>)}
              </Select>
            </>
          )
        }
      >
        {vv === "list" && (
          <Table>
            <thead><tr><th className={th}>Challan no.</th><th className={th}>Date</th><th className={th}>Department</th><th className={th}>Officer</th><th className={th}>Service</th><th className={th}>Payer</th><th className={thR}>Amount (₹)</th><th className={th}>Status</th><th className={th}>Paid at</th></tr></thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.no} {...openRow({ kind: "challan", no: c.no }, c.no)}>
                  <td className={td + " whitespace-nowrap font-medium"}>{c.no}</td><td className={td + " whitespace-nowrap"}>{dmy(c.date)}<div className="text-xs text-slate-500">{c.time}</div></td><td className={td}>{c.dept}</td><td className={td + " whitespace-nowrap"}>{c.officer.id}</td>
                  <td className={td}>{svcSum(c)}</td><td className={td}>{c.payer}</td><td className={tdR}>{inr(c.amt)}</td><td className={td}><Badge s={displayStatus(s, c)} /></td>
                  <td className={td + " whitespace-nowrap"}>{c.status === "Paid" ? `${CN[c.counter!]}, ${c.paidTime}` : ""}</td>
                </tr>
              ))}
              {!rows.length && <Empty cols={9}>No challans</Empty>}
            </tbody>
            <tfoot className={tfoot}><tr><td className={td} colSpan={6}>{rows.length} challans · {ld ? dmy(ld) : "all dates"}</td><td className={tdR}>{inr(sum(rows.filter((c) => c.status !== "Cancelled")))}</td><td className={td} colSpan={2}></td></tr></tfoot>
          </Table>
        )}

        {vv === "hoa" && (
          <Table>
            <thead><tr><th className={th}>Head of account</th><th className={th}>Tally ledger</th><th className={thR}>Lines</th><th className={thR}>Amount (₹)</th></tr></thead>
            <tbody>
              {Object.values(g).map((z) => <tr key={z.hoa} {...openRow({ kind: "info", eyebrow: `Head of account · ${dmy(d)}`, title: z.hoa, rows: [["Tally ledger", z.ledger], ["Lines paid", z.n], ["Amount", `₹${inr(z.t)}`]], challans: P.filter((c) => c.items.some((x) => x.hoa === z.hoa)).map((c) => c.no) }, z.hoa)}><td className={td}>{z.hoa}</td><td className={td}>{z.ledger}</td><td className={tdR}>{z.n}</td><td className={tdR}>{inr(z.t)}</td></tr>)}
              {!P.length && <Empty cols={4}>No paid challans</Empty>}
            </tbody>
            <tfoot className={tfoot}><tr><td className={td} colSpan={3}>Total paid</td><td className={tdR}>{inr(sum(P))}</td></tr></tfoot>
          </Table>
        )}

        {vv === "dept" && (
          <Table>
            <thead><tr><th className={th}>Department</th><th className={thR}>Generated</th><th className={thR}>Paid</th><th className={thR}>Paid (₹)</th><th className={thR}>Not paid</th><th className={thR}>Not paid (₹)</th></tr></thead>
            <tbody>
              {DEPTS.map((dp) => {
                const a = all.filter((c) => c.dept === dp && c.status !== "Cancelled");
                if (!a.length) return null;
                const p = a.filter((c) => c.status === "Paid"), u = a.filter((c) => c.status === "Unpaid");
                return <tr key={dp} {...openRow({ kind: "info", eyebrow: `Department · ${dmy(d)}`, title: dp, rows: [["Generated", a.length], ["Paid", `${p.length} · ₹${inr(sum(p))}`], ["Not paid", `${u.length} · ₹${inr(sum(u))}`]], challans: all.filter((c) => c.dept === dp).map((c) => c.no) }, dp)}><td className={td}>{dp}</td><td className={tdR}>{a.length}</td><td className={tdR}>{p.length}</td><td className={tdR}>{inr(sum(p))}</td><td className={tdR}>{u.length}</td><td className={tdR}>{inr(sum(u))}</td></tr>;
              })}
            </tbody>
            <tfoot className={tfoot}><tr><td className={td}>Total</td><td className={tdR}>{all.length - C.length}</td><td className={tdR}>{P.length}</td><td className={tdR}>{inr(sum(P))}</td><td className={tdR}>{U.length}</td><td className={tdR}>{inr(sum(U))}</td></tr></tfoot>
          </Table>
        )}

        {vv === "ao" && <AoTable d={d} />}

        {vv === "rf" && (
          <>
            <p className="mb-3 text-sm text-slate-500">Refunds approved by the Supervisor, ready to be paid. Refunds paid today are included in today&apos;s Tally file as Payment vouchers.</p>
            <Table>
              <thead><tr><th className={th}>Refund no.</th><th className={th}>Challan no.</th><th className={th}>Department</th><th className={th}>Payer</th><th className={thR}>Amount (₹)</th><th className={th}>Reason</th><th className={th}>Status</th><th className={thR}>Action / payment</th></tr></thead>
              <tbody>
                {rfRows.map((r) => (
                  <tr key={r.id} {...openRow({ kind: "refund", id: r.id }, r.id)}>
                    <td className={td + " whitespace-nowrap font-medium"}>{r.id}</td><td className={td + " whitespace-nowrap"}>{r.no}</td><td className={td}>{r.dept}</td><td className={td}>{r.payer}</td>
                    <td className={tdR}>{inr(r.amt)}</td><td className={td}>{r.reason}</td><td className={td}><Badge s={r.state} /></td>
                    <td className={td + " text-right"}>{r.state === "Approved" ? <Button size="sm" onClick={() => setRfPay(r.id)}>Mark refunded</Button> : <span className="text-xs text-slate-500">{r.mode} · {r.ref} · {dmy(r.paidDate)}</span>}</td>
                  </tr>
                ))}
                {!rfRows.length && <Empty cols={8}>No approved refunds</Empty>}
              </tbody>
            </Table>
          </>
        )}
      </Card>
      )}

      {screen === "tally" && (
        <>
          <Card title="Tally export" className="mb-5" actions={<Button onClick={() => setTally(true)}><FileText size={15} /> Open Tally export</Button>}>
            <p className="text-sm text-slate-600">
              Download the voucher file for a closed day or a whole period, import it in Tally (<b>Gateway of Tally › Import › Vouchers</b>), then confirm posting for each day below.
              Import the <b>ledger masters</b> file once before the first voucher file.
            </p>
          </Card>
          <DaysTable mode="tally" onPick={setD} onExport={(x) => { setD(x); setTally(true); }} onConfirm={(x) => { setD(x); setPost(true); }} />
        </>
      )}

      <TallyModal key={"tally-" + (tally ? d : "closed")} open={tally} d={d} onClose={() => setTally(false)} />

      <PostModal key={"post-" + (post ? d : "closed")} open={post} d={d} onClose={() => setPost(false)} />
      <RefundPayModal key={"rf-" + (rfPay ?? "closed")} id={rfPay} onClose={() => setRfPay(null)} />
      <Confirm state={confirm} onClose={() => setConfirm(null)} />
    </>
  );
}

function AoTable({ d }: { d: string }) {
  const { s } = useApp();
  const openRow = useRecord();
  const all = s.challans.filter((c) => c.date === d);
  const ids = [...new Set(all.map((c) => c.officer.id))].sort();
  const T = [0, 0, 0, 0, 0, 0];
  const data = ids.map((id) => {
    const a = all.filter((c) => c.officer.id === id), p = a.filter((c) => c.status === "Paid"), u = a.filter((c) => c.status === "Unpaid"), x = a.filter((c) => c.status === "Cancelled");
    const r = [a.length, p.length, sum(p), u.length, sum(u), x.length];
    r.forEach((n, i) => (T[i] += n));
    return { id, dept: a[0].dept, r };
  });
  return (
    <Table>
      <thead><tr><th className={th}>Officer ID</th><th className={th}>Department</th><th className={thR}>Generated</th><th className={thR}>Paid</th><th className={thR}>Paid (₹)</th><th className={thR}>Not paid</th><th className={thR}>Not paid (₹)</th><th className={thR}>Cancelled</th></tr></thead>
      <tbody>
        {data.map(({ id, dept, r }) => (
          <tr key={id} {...openRow({ kind: "info", eyebrow: `Assessing officer · ${dmy(d)}`, title: id, rows: [["Department", dept], ["Generated", r[0]], ["Paid", `${r[1]} · ₹${inr(r[2])}`], ["Not paid", `${r[3]} · ₹${inr(r[4])}`], ["Cancelled", r[5]]], challans: all.filter((c) => c.officer.id === id).map((c) => c.no) }, id)}><td className={td + " font-medium"}>{id}</td><td className={td}>{dept}</td><td className={tdR}>{r[0]}</td><td className={tdR}>{r[1]}</td><td className={tdR}>{inr(r[2])}</td><td className={tdR}>{r[3]}</td><td className={tdR}>{inr(r[4])}</td><td className={tdR}>{r[5]}</td></tr>
        ))}
        {!data.length && <Empty cols={8}>No challans</Empty>}
      </tbody>
      <tfoot className={tfoot}><tr><td className={td} colSpan={2}>Total</td><td className={tdR}>{T[0]}</td><td className={tdR}>{T[1]}</td><td className={tdR}>{inr(T[2])}</td><td className={tdR}>{T[3]}</td><td className={tdR}>{inr(T[4])}</td><td className={tdR}>{T[5]}</td></tr></tfoot>
    </Table>
  );
}

function PostModal({ open, d, onClose }: { open: boolean; d: string; onClose: () => void }) {
  const { s, mutate, toast } = useApp();
  const n = tallyCount(s, d);
  const P = s.challans.filter((c) => c.date === d && c.status === "Paid");
  const [pn, setPn] = useState("");
  const [on, setOn] = useState(s.today);
  const [e, setE] = useState("");
  function go() {
    if (pn === "") return setE("Enter vouchers created in Tally");
    if (+pn !== n) return setE(`Tally shows ${+pn} vouchers; file has ${n}. Check the import in Tally before confirming.`);
    if (!on) return setE("Enter date imported");
    mutate((x) => {
      const bt = x.batches.find((b) => b.date === d)!;
      bt.posted = { on, at: x.today + " " + nowHM(), n, by: "Accountant" };
      log(x, "Accountant", `Confirmed posted in Tally · ${n} vouchers`, dmy(d));
    });
    onClose();
    toast("Marked as posted in Tally");
  }
  return (
    <Modal open={open} onClose={onClose} title={`Confirm posting in Tally · ${dmy(d)}`} footer={<><Button variant="outline" onClick={onClose}>Back</Button><Button onClick={go}>Confirm posted</Button></>}>
      <KV rows={[["Vouchers in file", <b key="n">{n}</b>], ["Receipts", `${P.length} · ₹${inr(sum(P))}`], ["File downloaded", s.batches.find((b) => b.date === d)?.at ?? "—"]]} keyWidth={140} />
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Field label="Date imported in Tally" htmlFor="pd"><Input id="pd" type="date" value={on} onChange={(x) => setOn(x.target.value)} /></Field>
        <Field label="Vouchers created in Tally" htmlFor="pn" hint={`Demo: enter ${n}`}><Input id="pn" className="num" inputMode="numeric" value={pn} onChange={(x) => setPn(x.target.value.replace(/\D/g, ""))} /></Field>
      </div>
      {e && <Msg kind="bad" className="mt-3">{e}</Msg>}
    </Modal>
  );
}

function RefundPayModal({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { s, mutate, toast } = useApp();
  const r = id ? s.refunds.find((x) => x.id === id) : undefined;
  const [mode, setMode] = useState("Cheque");
  const [ref, setRef] = useState("");
  const [e, setE] = useState("");
  function go() {
    if (!ref.trim()) return setE("Enter cheque / UTR / voucher no.");
    mutate((x) => {
      const y = x.refunds.find((z) => z.id === id)!;
      y.state = "Refunded";
      y.mode = mode;
      y.ref = ref.trim();
      y.paidDate = x.today;
      log(x, "Accountant", "Refund paid ₹" + inr(y.amt), y.id);
    });
    onClose();
    toast("Refund marked as paid");
  }
  return (
    <Modal open={!!r} onClose={onClose} title={r ? `Pay refund ${r.id}` : ""} footer={<><Button variant="outline" onClick={onClose}>Back</Button><Button onClick={go}>Save</Button></>}>
      {r && <KV rows={[["Payer", r.payer], ["Challan", r.no], ["Amount", <b key="a">₹{inr(r.amt)}</b>], ["Approved", `${r.dec ?? ""}${r.decRm ? ` · ${r.decRm}` : ""}`]]} />}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Field label="Paid by" htmlFor="pm"><Select id="pm" value={mode} onChange={(x) => setMode(x.target.value)}><option>Cheque</option><option>Bank transfer</option><option>Cash</option></Select></Field>
        <Field label="Cheque / UTR / voucher no." htmlFor="pr" required><Input id="pr" value={ref} onChange={(x) => setRef(x.target.value)} /></Field>
      </div>
      {e && <Msg kind="bad" className="mt-3">{e}</Msg>}
    </Modal>
  );
}

/* ---------------- Tally export: one day, a period, or ledger masters ---------------- */
type TallyTab = "day" | "period" | "masters";

function TallyModal({ open, d, onClose }: { open: boolean; d: string; onClose: () => void }) {
  const { s, mutate, toast } = useApp();
  const closed = [...new Set(s.challans.map((c) => c.date))].filter((x) => closedDay(s, x)).sort();
  const [tab, setTab] = useState<TallyTab>("day");
  const [from, setFrom] = useState(closed[0] ?? d);
  const [to, setTo] = useState(closed[closed.length - 1] ?? d);

  const shut = closedDay(s, d);
  const bt = s.batches.find((b) => b.date === d);
  const days = closed.filter((x) => x >= from && x <= to);
  const paidOn = (x: string) => s.challans.filter((c) => c.date === x && c.status === "Paid");
  const ledgers = tallyLedgers(s);

  /** Marks each day's batch as "file downloaded" (unless already posted) and writes the audit trail. */
  const markDownloaded = (list: string[], what: string) =>
    mutate((x) => {
      const t = x.today + " " + nowHM();
      list.forEach((day) => {
        const b = x.batches.find((y) => y.date === day);
        if (b?.posted) return;
        if (b) b.at = t;
        else x.batches.push({ date: day, at: t });
      });
      log(x, "Accountant", what, list.length === 1 ? dmy(list[0]) : `${dmy(list[0])} – ${dmy(list[list.length - 1])}`);
    });

  let xml = "", file = "", summary: React.ReactNode = null, block: React.ReactNode = null, run = () => {};
  if (tab === "day") {
    const P = paidOn(d), dep = s.dep[d];
    if (!shut) block = <Msg kind="warn">The day {dmy(d)} is still open. The Tally file is available after the Cashier closes the day, so late receipts are not missed.</Msg>;
    xml = tallyXml(s, d);
    file = `GHADC_Tally_${d.replace(/-/g, "")}.xml`;
    summary = <>{tallyCount(s, d)} vouchers · {P.length} receipts · ₹{inr(sum(P))}{dep && ` · ${dep.lines.length} bank deposit entr${dep.lines.length > 1 ? "ies" : "y"}`}{bt?.posted && <> · <b>already posted on {dmy(bt.posted.on)}</b>, this download is a reference copy</>}</>;
    run = () => markDownloaded([d], bt?.posted ? "Tally file downloaded (reference copy)" : "Tally file downloaded");
  } else if (tab === "period") {
    if (!closed.length) block = <Msg kind="warn">No closed days yet. Days appear here once the Cashier closes them.</Msg>;
    else if (!days.length) block = <Msg kind="warn">No closed days between these dates.</Msg>;
    const n = days.reduce((a, x) => a + tallyCount(s, x), 0), amt = days.reduce((a, x) => a + sum(paidOn(x)), 0);
    xml = tallyRangeXml(s, days);
    file = `GHADC_Tally_${from.replace(/-/g, "")}_to_${to.replace(/-/g, "")}.xml`;
    summary = <>{days.length} closed day{days.length === 1 ? "" : "s"} · {n} vouchers · receipts ₹{inr(amt)}. Use <b>Confirm posted</b> for each day after importing.</>;
    run = () => markDownloaded(days, `Tally file downloaded for ${days.length} days`);
  } else {
    xml = tallyMastersXml(s);
    file = "GHADC_Tally_Ledger_Masters.xml";
    const inc = ledgers.filter((l) => l.group === INCOME_GROUP).length;
    summary = <>{ledgers.length} ledgers · {inc} under <b>{INCOME_GROUP}</b> · {ledgers.length - inc} under <b>{BANK_GROUP}</b>. Import this once, before the first voucher file, so every ledger already exists in Tally. Cash is built into Tally and is not included.</>;
    run = () => mutate((x) => log(x, "Accountant", "Tally ledger masters downloaded", `${ledgers.length} ledgers`));
  }

  const go = () => {
    download(file, xml, "application/xml");
    run();
    toast(tab === "masters" ? "Ledger masters downloaded" : "Tally XML downloaded");
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      wide
      title="Tally export"
      footer={<><Button variant="outline" onClick={onClose}>Close</Button><Button disabled={!!block} onClick={go}><Download size={15} /> Download XML</Button></>}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Seg<TallyTab> value={tab} onChange={setTab} items={[{ v: "day", label: `Day · ${dmy(d)}` }, { v: "period", label: "Period" }, { v: "masters", label: "Ledger masters" }]} />
        <span className="text-xs text-slate-500">In Tally: Gateway of Tally › Import › {tab === "masters" ? "Masters" : "Vouchers"}</span>
      </div>
      {tab === "period" && (
        <div className="mb-4 grid gap-3 sm:grid-cols-2">
          <Field label="From" htmlFor="tf"><Select id="tf" value={from} onChange={(e) => setFrom(e.target.value)}>{closed.map((x) => <option key={x} value={x}>{dmy(x)}</option>)}</Select></Field>
          <Field label="To" htmlFor="tt"><Select id="tt" value={to} onChange={(e) => setTo(e.target.value)}>{closed.map((x) => <option key={x} value={x}>{dmy(x)}</option>)}</Select></Field>
        </div>
      )}
      {block ?? (
        <>
          <p className="mb-3 text-sm text-slate-600">{summary}</p>
          <pre className="max-h-[340px] overflow-auto rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11.5px] leading-snug">{xml}</pre>
        </>
      )}
    </Modal>
  );
}

/* ---------------- Day-by-day status: reconciliation and Tally posting ---------------- */
function DaysTable({ mode, onPick, onExport, onConfirm }: { mode: "reconcile" | "tally"; onPick: (d: string) => void; onExport?: (d: string) => void; onConfirm?: (d: string) => void }) {
  const { s } = useApp();
  const openRow = useRecord();
  const days = [...new Set(s.challans.map((c) => c.date))].sort().reverse();
  const row = (x: string) => {
    const sys = sum(s.challans.filter((c) => c.date === x && c.status === "Paid"));
    const hs = COUNTERS.map((k) => s.hand[x + "|" + k]);
    const rec = hs.every(Boolean) ? hs.reduce((a, h) => a + h!.counted, 0) : null;
    const dep = s.dep[x];
    const b = s.batches.find((y) => y.date === x);
    return { x, sys, rec, dep: dep?.amount ?? null, shut: closedDay(s, x), b };
  };
  const rows = days.map(row);
  const money = (n: number | null) => (n === null ? <span className="text-slate-400">—</span> : inr(n));
  return (
    <Card title={mode === "tally" ? "Posting status by day" : "Day by day"} bodyClass="p-0">
      <Table className="rounded-none! border-0!">
        <thead>
          <tr>
            <th className={th}>Business date</th>
            <th className={thR}>System (₹)</th>
            {mode === "reconcile" && <><th className={thR}>Cash received (₹)</th><th className={thR}>Deposited (₹)</th><th className={th}>Check</th></>}
            {mode === "tally" && <><th className={th}>Day</th><th className={th}>Tally</th><th className={thR}>Action</th></>}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.x} {...openRow({ kind: "info", eyebrow: "Business day", title: dmy(r.x), badge: r.shut ? "Closed" : "Open", rows: [["Collected (system)", `₹${inr(r.sys)}`], ["Cash received", r.rec === null ? "Pending" : `₹${inr(r.rec)}`], ["Deposited", r.dep === null ? "Pending" : `₹${inr(r.dep)}`], ["Tally", r.b?.posted ? `Posted ${dmy(r.b.posted.on)} · ${r.b.posted.n} vouchers` : r.b ? "File downloaded" : "Not exported"]], challans: s.challans.filter((c) => c.date === r.x && c.status === "Paid").map((c) => c.no) }, dmy(r.x))}>
              <td className={td + " whitespace-nowrap"}><button type="button" onClick={() => onPick(r.x)} className="cursor-pointer font-medium text-navy-600 hover:underline">{dmy(r.x)}</button>{r.x === s.today && <span className="ml-2 text-xs text-slate-500">today</span>}</td>
              <td className={tdR}>{inr(r.sys)}</td>
              {mode === "reconcile" && (
                <>
                  <td className={tdR}>{money(r.rec)}</td>
                  <td className={tdR}>{money(r.dep)}</td>
                  <td className={td}>
                    {r.rec === null ? <Badge s="Pending">Cash pending</Badge> : r.rec !== r.sys ? <Badge s="Difference">Cash ₹{inr(Math.abs(r.rec - r.sys))} {r.rec < r.sys ? "short" : "excess"}</Badge> : r.dep === null ? <Badge s="Pending">Deposit pending</Badge> : r.dep !== r.rec ? <Badge s="Difference">Bank ₹{inr(Math.abs(r.dep - r.rec))} off</Badge> : <Badge s="Matches" />}
                  </td>
                </>
              )}
              {mode === "tally" && (
                <>
                  <td className={td}>{r.shut ? <Badge s="Closed" /> : <Badge s="Open" />}</td>
                  <td className={td}>{r.b?.posted ? <Badge s="Posted">Posted {dmy(r.b.posted.on)}</Badge> : r.b ? <Badge s="Pending">File downloaded</Badge> : <span className="text-xs text-slate-500">{r.shut ? "Not exported" : "After day close"}</span>}</td>
                  <td className={td + " text-right"}>
                    <div className="inline-flex gap-1.5">
                      {r.shut && <Button size="sm" variant="outline" onClick={() => onExport?.(r.x)}><Download size={13} /> XML</Button>}
                      {r.b && !r.b.posted && <Button size="sm" onClick={() => onConfirm?.(r.x)}>Confirm posted</Button>}
                    </div>
                  </td>
                </>
              )}
            </tr>
          ))}
          {!rows.length && <Empty cols={5}>No business days yet</Empty>}
        </tbody>
      </Table>
    </Card>
  );
}
