"use client";

import { useState } from "react";
import { AlertTriangle, Check, ClipboardList, ShieldCheck, X } from "lucide-react";
import { useApp } from "@/lib/store";
import { dmy, inr, nowHM } from "@/lib/format";
import { CN, DEPTS, OFF, SERVICES } from "@/lib/masters";
import { findChallan, log } from "@/lib/sel";
import { Badge, Button, Card, Empty, Field, Input, KV, Kpi, Modal, Msg, PageHeader, Seg, Table, td, tdR, th, thR, trHover } from "@/components/ui";

type View = "rf" | "ex" | "svc" | "off" | "log";

export default function SupervisorPage() {
  const { s } = useApp();
  const [v, setV] = useState<View>("rf");
  const [dec, setDec] = useState<{ id: string; ok: boolean } | null>(null);

  const pending = s.refunds.filter((r) => r.state === "Requested");
  const ex: { d: string; t: string; x: string; sev: "high" | "mid" }[] = [];
  s.challans.filter((c) => c.status === "Cancelled").forEach((c) => ex.push({ d: dmy(c.date), t: "Cancelled", x: `${c.no} · ₹${inr(c.amt)} · ${c.cancel!.reason} · ${c.cancel!.rm} · by ${c.cancel!.by.id}`, sev: "mid" }));
  s.challans.filter((c) => c.reprints).forEach((c) => ex.push({ d: dmy(c.date), t: "Reprinted", x: `${c.no} · ${c.reprints}× · ${c.officer.id}`, sev: "mid" }));
  Object.entries(s.hand).filter(([, h]) => h.copies !== h.n).forEach(([k, h]) => ex.push({ d: dmy(k.split("|")[0]), t: "Copy 1 short", x: `${CN[k.split("|")[1]]} · ${h.copies} of ${h.n} received · ${h.rm}`, sev: "high" }));
  Object.entries(s.hand).filter(([, h]) => h.var).forEach(([k, h]) => ex.push({ d: dmy(k.split("|")[0]), t: "Cash difference", x: `${CN[k.split("|")[1]]} · ₹${inr(h.var)} · ${h.rm}`, sev: "high" }));
  s.batches.filter((b) => !b.posted).forEach((b) => ex.push({ d: dmy(b.date), t: "Tally not confirmed", x: `File downloaded ${b.at} · posting not confirmed`, sev: "mid" }));
  Object.keys(s.days).filter((d) => !s.dep[d]).forEach((d) => ex.push({ d: dmy(d), t: "Deposit pending", x: "Day closed, bank deposit not entered", sev: "high" }));
  const refunded = s.refunds.filter((r) => r.state === "Refunded");

  return (
    <>
      <PageHeader icon={<ShieldCheck size={22} />} title="Supervisor" sub="Finance Officer · approvals, exceptions and masters" />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi tone="gold" label="Awaiting approval" value={pending.length} sub={`₹${inr(pending.reduce((a, r) => a + r.amt, 0))}`} icon={<ClipboardList size={16} />} />
        <Kpi tone="navy" label="Approved, unpaid" value={s.refunds.filter((r) => r.state === "Approved").length} sub="With Accountant" />
        <Kpi tone="green" label="Refunded" value={refunded.length} sub={`₹${inr(refunded.reduce((a, r) => a + r.amt, 0))}`} />
        <Kpi label="Open exceptions" value={ex.length} sub={`${ex.filter((e) => e.sev === "high").length} high priority`} icon={<AlertTriangle size={16} />} />
      </div>

      <Card
        title={
          <Seg value={v} onChange={setV} items={[
            { v: "rf", label: "Refund approvals", count: pending.length },
            { v: "ex", label: "Exceptions", count: ex.length },
            { v: "svc", label: "Services" },
            { v: "off", label: "Officers" },
            { v: "log", label: "Activity log" },
          ]} />
        }
      >
        {v === "rf" && (
          <Table>
            <thead><tr><th className={th}>Refund no.</th><th className={th}>Challan no.</th><th className={th}>Department</th><th className={th}>Payer</th><th className={thR}>Paid (₹)</th><th className={thR}>Refund (₹)</th><th className={th}>Reason / justification</th><th className={th}>Officer</th><th className={thR}>Decision</th></tr></thead>
            <tbody>
              {s.refunds.slice().reverse().map((r) => (
                <tr key={r.id} className={trHover}>
                  <td className={td + " whitespace-nowrap font-medium"}>{r.id}</td>
                  <td className={td + " whitespace-nowrap"}>{r.no}</td>
                  <td className={td}>{r.dept}</td>
                  <td className={td}>{r.payer}</td>
                  <td className={tdR}>{inr(findChallan(s, r.no)?.amt ?? 0)}</td>
                  <td className={tdR + " font-semibold"}>{inr(r.amt)}</td>
                  <td className={td}><div>{r.reason}</div><div className="text-xs text-slate-500">{r.rm}</div></td>
                  <td className={td}>{r.by}</td>
                  <td className={td + " text-right"}>
                    {r.state === "Requested" ? (
                      <div className="inline-flex gap-1.5">
                        <Button size="sm" variant="success" onClick={() => setDec({ id: r.id, ok: true })}><Check size={13} /> Approve</Button>
                        <Button size="sm" variant="danger" onClick={() => setDec({ id: r.id, ok: false })}><X size={13} /> Reject</Button>
                      </div>
                    ) : (
                      <div className="flex flex-col items-end gap-0.5"><Badge s={r.state} />{r.decRm && <span className="max-w-[200px] text-right text-xs text-slate-500">{r.decRm}</span>}</div>
                    )}
                  </td>
                </tr>
              ))}
              {!s.refunds.length && <Empty cols={9}>No refund requests</Empty>}
            </tbody>
          </Table>
        )}

        {v === "ex" && (
          <Table>
            <thead><tr><th className={th}>Date</th><th className={th}>Type</th><th className={th}>Detail</th></tr></thead>
            <tbody>
              {ex.map((e, i) => (
                <tr key={i} className={trHover}>
                  <td className={td + " whitespace-nowrap"}>{e.d}</td>
                  <td className={td}><Badge s={e.sev === "high" ? "Rejected" : "Pending"}>{e.t}</Badge></td>
                  <td className={td}>{e.x}</td>
                </tr>
              ))}
              {!ex.length && <Empty cols={3}>No exceptions</Empty>}
            </tbody>
          </Table>
        )}

        {v === "svc" && (
          <Table>
            <thead><tr><th className={th}>Code</th><th className={th}>Department</th><th className={th}>Service</th><th className={th}>Head of account</th><th className={th}>Tally ledger</th><th className={thR}>Fixed rate</th></tr></thead>
            <tbody>
              {SERVICES.map((x) => (
                <tr key={x.code} className={trHover}><td className={td}>{x.code}</td><td className={td}>{x.dept}</td><td className={td}>{x.name}</td><td className={td}>{x.hoa}</td><td className={td}>{x.ledger}</td><td className={tdR}>{x.rate ? "₹" + x.rate : "—"}</td></tr>
              ))}
            </tbody>
          </Table>
        )}

        {v === "off" && (
          <Table>
            <thead><tr><th className={th}>Officer ID</th><th className={th}>Name</th><th className={th}>Department</th><th className={thR}>Services</th></tr></thead>
            <tbody>
              {DEPTS.map((d) => (
                <tr key={d} className={trHover}><td className={td + " font-medium"}>{OFF[d].id}</td><td className={td}>{OFF[d].name}</td><td className={td}>{d}</td><td className={tdR}>{SERVICES.filter((x) => x.dept === d).length}</td></tr>
              ))}
            </tbody>
          </Table>
        )}

        {v === "log" && (
          <Table>
            <thead><tr><th className={th}>Date</th><th className={th}>Time</th><th className={th}>User</th><th className={th}>Action</th><th className={th}>Reference</th></tr></thead>
            <tbody>
              {s.audit.slice(0, 200).map((a, i) => (
                <tr key={i} className={trHover}><td className={td + " whitespace-nowrap"}>{dmy(a.date)}</td><td className={td}>{a.ts}</td><td className={td}>{a.user}</td><td className={td}>{a.action}</td><td className={td + " whitespace-nowrap"}>{a.ref}</td></tr>
              ))}
              {!s.audit.length && <Empty cols={5}>No activity yet</Empty>}
            </tbody>
          </Table>
        )}
      </Card>

      <DecisionModal key={dec ? dec.id + dec.ok : "none"} dec={dec} onClose={() => setDec(null)} />
    </>
  );
}

function DecisionModal({ dec, onClose }: { dec: { id: string; ok: boolean } | null; onClose: () => void }) {
  const { s, mutate, toast } = useApp();
  const r = dec ? s.refunds.find((x) => x.id === dec.id) : undefined;
  const c = r ? findChallan(s, r.no) : undefined;
  const [rm, setRm] = useState("");
  const [e, setE] = useState("");
  function go() {
    if (!dec) return;
    if (!dec.ok && !rm.trim()) return setE("Enter the reason for rejection");
    mutate((x) => {
      const y = x.refunds.find((z) => z.id === dec.id)!;
      y.state = dec.ok ? "Approved" : "Rejected";
      y.dec = x.today + " " + nowHM();
      y.decRm = rm.trim() || (dec.ok ? "Approved" : "");
      log(x, "Finance Officer", `${dec.ok ? "Approved" : "Rejected"} refund ₹${inr(y.amt)}`, y.id);
    });
    onClose();
    toast(dec.ok ? "Refund approved – sent to Accountant for payment" : "Refund rejected", dec.ok ? "ok" : "info");
  }
  return (
    <Modal
      open={!!r}
      onClose={onClose}
      title={dec?.ok ? `Approve refund ${r?.id}` : `Reject refund ${r?.id}`}
      footer={<><Button variant="outline" onClick={onClose}>Back</Button><Button variant={dec?.ok ? "success" : "danger"} onClick={go}>{dec?.ok ? "Approve" : "Reject"}</Button></>}
    >
      {r && c && (
        <KV rows={[
          ["Payer", r.payer],
          ["Challan", `${c.no} · paid ₹${inr(c.amt)} on ${dmy(c.date)}${c.counter ? ` · ${CN[c.counter]}` : ""}`],
          ["Refund", <b key="a">₹{inr(r.amt)}</b>],
          ["Reason", r.reason],
          ["Justification", r.rm],
          ["Requested by", `${r.by} · ${r.at}`],
        ]} />
      )}
      <Field label={dec?.ok ? "Remarks (optional)" : "Reason for rejection"} htmlFor="drm" className="mt-4" required={!dec?.ok}>
        <Input id="drm" value={rm} onChange={(x) => setRm(x.target.value)} />
      </Field>
      {e && <Msg kind="bad" className="mt-3">{e}</Msg>}
    </Modal>
  );
}
