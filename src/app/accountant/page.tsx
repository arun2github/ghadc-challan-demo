"use client";

import { useState } from "react";
import { Calculator, CheckCircle2, Download, FileSpreadsheet, FileText, Banknote, Ban, Clock } from "lucide-react";
import { useApp } from "@/lib/store";
import { dmy, inr, nowHM } from "@/lib/format";
import { CN, COUNTERS, DEPTS } from "@/lib/masters";
import { closedDay, displayStatus, log, sum, svcSum } from "@/lib/sel";
import { download, registerCsv, tallyCount, tallyXml } from "@/lib/tally";
import { Badge, Button, Card, Confirm, ConfirmState, Empty, Field, Input, KV, Kpi, Modal, Msg, PageHeader, Seg, Select, Table, td, tdR, tfoot, th, thR, trHover } from "@/components/ui";

type View = "list" | "hoa" | "dept" | "ao" | "rf";

export default function AccountantPage() {
  const { s, mutate, toast } = useApp();
  const dates = [...new Set(s.challans.map((c) => c.date))].sort().reverse();
  const [d, setD] = useState(dates[0]);
  const [st, setSt] = useState("All");
  const [dept, setDept] = useState("All");
  const [v, setV] = useState<View>("list");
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
  const shut = closedDay(s, d);
  const bt = s.batches.find((b) => b.date === d);
  const rows = all.filter((c) => (st === "All" || c.status === st) && (dept === "All" || c.dept === dept));
  const approved = s.refunds.filter((r) => r.state === "Approved").length;
  const rfRows = s.refunds.filter((r) => r.state === "Approved" || r.state === "Refunded").slice().reverse();

  const g: Record<string, { hoa: string; ledger: string; n: number; t: number }> = {};
  P.forEach((c) => c.items.forEach((x) => { (g[x.hoa] ||= { hoa: x.hoa, ledger: x.ledger, n: 0, t: 0 }); g[x.hoa].n++; g[x.hoa].t += x.amt; }));

  const match = (a: number, b: number) => (a === b ? <Badge s="Matches" /> : <Badge s="Difference">{b < a ? "Short" : "Excess"} ₹{inr(Math.abs(b - a))}</Badge>);

  function openTally() {
    const go = () => {
      mutate((x) => {
        const t = x.today + " " + nowHM();
        const b = x.batches.find((y) => y.date === d);
        if (!b?.posted) { if (b) b.at = t; else x.batches.push({ date: d, at: t }); }
        log(x, "Accountant", b?.posted ? "Tally file downloaded (reference copy)" : "Tally file downloaded", dmy(d));
      });
      setTally(true);
    };
    if (bt?.posted) setConfirm({ msg: "Already posted to Tally. Download a copy for reference only?", label: "Download", onYes: go });
    else go();
  }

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
        title="Accountant"
        sub={<>Reconciliation, reports and Tally posting · collections for {dmy(d)}</>}
        actions={
          <>
            <Select aria-label="Business date" className="w-auto min-w-[170px]" value={d} onChange={(e) => setD(e.target.value)}>
              {dates.map((x) => <option key={x} value={x}>{dmy(x)}{x === s.today ? " (today)" : ""}</option>)}
            </Select>
            <Button variant="outline" onClick={() => { download(`GHADC_Challans_${d.replace(/-/g, "")}.csv`, registerCsv(s, d), "text/csv"); toast("Challan register downloaded"); }}>
              <FileSpreadsheet size={15} /> Excel
            </Button>
            <Button disabled={!shut} title={shut ? "" : "Available after the cashier closes the day"} onClick={openTally}><FileText size={15} /> Tally file</Button>
          </>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Challans generated" value={all.length} sub={`₹${inr(sum(all.filter((c) => c.status !== "Cancelled")))}`} icon={<FileText size={16} />} />
        <Kpi tone="navy" label="Paid" value={P.length} sub={`₹${inr(sum(P))}`} icon={<Banknote size={16} />} />
        <Kpi tone="gold" label={shut ? "Not paid (lapsed)" : "Not paid yet"} value={U.length} sub={`₹${inr(sum(U))}`} icon={<Clock size={16} />} />
        <Kpi label="Cancelled" value={C.length} sub={`₹${inr(sum(C))}`} icon={<Ban size={16} />} />
      </div>

      <Card title="Reconciliation" className="mb-5" bodyClass="p-0">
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

      <Card
        title={<Seg value={v} onChange={setV} items={[{ v: "list", label: "Challans" }, { v: "hoa", label: "Head-wise" }, { v: "dept", label: "Department-wise" }, { v: "ao", label: "AO-wise" }, { v: "rf", label: "Refunds", count: approved }]} />}
        actions={
          v === "list" && (
            <>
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
        {v === "list" && (
          <Table>
            <thead><tr><th className={th}>Challan no.</th><th className={th}>Time</th><th className={th}>Department</th><th className={th}>Officer</th><th className={th}>Service</th><th className={th}>Payer</th><th className={thR}>Amount (₹)</th><th className={th}>Status</th><th className={th}>Paid at</th></tr></thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.no} className={trHover}>
                  <td className={td + " whitespace-nowrap font-medium"}>{c.no}</td><td className={td}>{c.time}</td><td className={td}>{c.dept}</td><td className={td + " whitespace-nowrap"}>{c.officer.id}</td>
                  <td className={td}>{svcSum(c)}</td><td className={td}>{c.payer}</td><td className={tdR}>{inr(c.amt)}</td><td className={td}><Badge s={displayStatus(s, c)} /></td>
                  <td className={td + " whitespace-nowrap"}>{c.status === "Paid" ? `${CN[c.counter!]}, ${c.paidTime}` : ""}</td>
                </tr>
              ))}
              {!rows.length && <Empty cols={9}>No challans</Empty>}
            </tbody>
            <tfoot className={tfoot}><tr><td className={td} colSpan={6}>{rows.length} challans</td><td className={tdR}>{inr(sum(rows.filter((c) => c.status !== "Cancelled")))}</td><td className={td} colSpan={2}></td></tr></tfoot>
          </Table>
        )}

        {v === "hoa" && (
          <Table>
            <thead><tr><th className={th}>Head of account</th><th className={th}>Tally ledger</th><th className={thR}>Lines</th><th className={thR}>Amount (₹)</th></tr></thead>
            <tbody>
              {Object.values(g).map((z) => <tr key={z.hoa} className={trHover}><td className={td}>{z.hoa}</td><td className={td}>{z.ledger}</td><td className={tdR}>{z.n}</td><td className={tdR}>{inr(z.t)}</td></tr>)}
              {!P.length && <Empty cols={4}>No paid challans</Empty>}
            </tbody>
            <tfoot className={tfoot}><tr><td className={td} colSpan={3}>Total paid</td><td className={tdR}>{inr(sum(P))}</td></tr></tfoot>
          </Table>
        )}

        {v === "dept" && (
          <Table>
            <thead><tr><th className={th}>Department</th><th className={thR}>Generated</th><th className={thR}>Paid</th><th className={thR}>Paid (₹)</th><th className={thR}>Not paid</th><th className={thR}>Not paid (₹)</th></tr></thead>
            <tbody>
              {DEPTS.map((dp) => {
                const a = all.filter((c) => c.dept === dp && c.status !== "Cancelled");
                if (!a.length) return null;
                const p = a.filter((c) => c.status === "Paid"), u = a.filter((c) => c.status === "Unpaid");
                return <tr key={dp} className={trHover}><td className={td}>{dp}</td><td className={tdR}>{a.length}</td><td className={tdR}>{p.length}</td><td className={tdR}>{inr(sum(p))}</td><td className={tdR}>{u.length}</td><td className={tdR}>{inr(sum(u))}</td></tr>;
              })}
            </tbody>
            <tfoot className={tfoot}><tr><td className={td}>Total</td><td className={tdR}>{all.length - C.length}</td><td className={tdR}>{P.length}</td><td className={tdR}>{inr(sum(P))}</td><td className={tdR}>{U.length}</td><td className={tdR}>{inr(sum(U))}</td></tr></tfoot>
          </Table>
        )}

        {v === "ao" && <AoTable d={d} />}

        {v === "rf" && (
          <>
            <p className="mb-3 text-sm text-slate-500">Refunds approved by the Supervisor, ready to be paid. Refunds paid today are included in today&apos;s Tally file as Payment vouchers.</p>
            <Table>
              <thead><tr><th className={th}>Refund no.</th><th className={th}>Challan no.</th><th className={th}>Department</th><th className={th}>Payer</th><th className={thR}>Amount (₹)</th><th className={th}>Reason</th><th className={th}>Status</th><th className={thR}>Action / payment</th></tr></thead>
              <tbody>
                {rfRows.map((r) => (
                  <tr key={r.id} className={trHover}>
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

      {/* Tally file */}
      <Modal
        open={tally}
        onClose={() => setTally(false)}
        wide
        title={`Tally file · ${dmy(d)}`}
        footer={<><Button variant="outline" onClick={() => setTally(false)}>Close</Button><Button onClick={() => { download(`GHADC_Tally_${d.replace(/-/g, "")}.xml`, tallyXml(s, d), "application/xml"); toast("Tally XML downloaded"); }}><Download size={15} /> Download XML</Button></>}
      >
        <p className="mb-3 text-sm text-slate-600">
          {tallyCount(s, d)} vouchers · {P.length} receipts · ₹{inr(sum(P))}
          {dep && ` · ${dep.lines.length} bank deposit entr${dep.lines.length > 1 ? "ies" : "y"}`}. In Tally: <b>Import › Vouchers</b>. After importing, use <b>Confirm posted</b>.
        </p>
        <pre className="max-h-[360px] overflow-auto rounded-md border border-slate-200 bg-slate-50 p-3 text-[11.5px] leading-snug">{tallyXml(s, d)}</pre>
      </Modal>

      <PostModal key={"post-" + (post ? d : "closed")} open={post} d={d} onClose={() => setPost(false)} />
      <RefundPayModal key={"rf-" + (rfPay ?? "closed")} id={rfPay} onClose={() => setRfPay(null)} />
      <Confirm state={confirm} onClose={() => setConfirm(null)} />
    </>
  );
}

function AoTable({ d }: { d: string }) {
  const { s } = useApp();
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
          <tr key={id} className={trHover}><td className={td + " font-medium"}>{id}</td><td className={td}>{dept}</td><td className={tdR}>{r[0]}</td><td className={tdR}>{r[1]}</td><td className={tdR}>{inr(r[2])}</td><td className={tdR}>{r[3]}</td><td className={tdR}>{inr(r[4])}</td><td className={tdR}>{r[5]}</td></tr>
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
