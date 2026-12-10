"use client";

import { useState } from "react";
import { BadgeCheck, Printer, Search } from "lucide-react";
import { useApp } from "@/lib/store";
import { dmy, inr } from "@/lib/format";
import { CN } from "@/lib/masters";
import { displayStatus, findChallan } from "@/lib/sel";
import { ChallanSheet } from "@/components/ChallanSheet";
import { Badge, Button, Card, Input, KV, Modal, Msg, PageHeader } from "@/components/ui";

export default function VerifyPage() {
  const { s } = useApp();
  const [q, setQ] = useState("");
  const [no, setNo] = useState<string | null | undefined>(undefined);
  const [view, setView] = useState(false);
  const r = no ? findChallan(s, no) : undefined;
  const st = r ? displayStatus(s, r) : "";

  const rows: [string, React.ReactNode][] = r
    ? [
        ["Payer", r.payer],
        ["Department", r.dept],
        ["Service", r.items.map((x) => x.name).join(", ")],
        ["Amount", <b key="a" className="num">₹{inr(r.amt)}</b>],
        ["Issued", `${dmy(r.date)} ${r.time}`],
      ]
    : [];
  if (r?.status === "Paid") rows.push(["Paid", `${dmy(r.date)} ${r.paidTime} · ${CN[r.counter!]} · Txn ${r.txn}`]);
  if (r?.status === "Cancelled") rows.push(["Cancelled", `${r.cancel!.reason} – ${r.cancel!.rm}`]);

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader icon={<BadgeCheck size={22} />} title="Verify a challan" sub="Office use: confirm a challan is paid before releasing the service, by number or QR scan" />
      <Card>
        <form onSubmit={(e) => { e.preventDefault(); setNo(findChallan(s, q)?.no ?? null); }} className="flex gap-2">
          <Input aria-label="Challan no." className="h-12 shrink border-navy-200! bg-navy-50! px-5 text-base font-medium text-navy-800 shadow-inner placeholder:text-navy-500/60 focus:bg-white!" value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. GHADC/26-27/000125" />
          <Button type="submit" size="lg" className="shrink-0"><Search size={16} /> Verify</Button>
        </form>
        <p className="mt-1.5 text-xs text-slate-500">
          Demo numbers:{" "}
          {s.challans.slice(-3).map((c) => (
            <button key={c.no} type="button" onClick={() => { setQ(c.no); setNo(c.no); }} className="mr-2 cursor-pointer font-medium text-navy-600 hover:underline">{c.no}</button>
          ))}
        </p>

        {no === null && <Msg kind="bad" className="mt-4">No challan found with this number.</Msg>}
        {r && (
          <div className="mt-5 rounded-lg border border-slate-200">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
              <div className="font-semibold text-navy-800">{r.no}</div>
              <Badge s={st} />
            </div>
            <div className="p-4">
              <KV rows={rows} />
              {st === "Not paid" && <Msg kind="warn" className="mt-4">Not yet paid. Pay in cash at the GHADC cash counter, Tura, today ({dmy(r.date)}).</Msg>}
              {st === "Lapsed" && <Msg kind="info" className="mt-4">This challan lapsed unpaid. Ask the department for a fresh challan.</Msg>}
              <div className="mt-4"><Button variant="outline" size="sm" onClick={() => setView(true)}><Printer size={13} /> View challan</Button></div>
            </div>
          </div>
        )}
      </Card>

      <Modal open={view && !!r} onClose={() => setView(false)} wide title={r?.no} footer={<><Button variant="outline" onClick={() => setView(false)}>Close</Button><Button onClick={() => window.print()}><Printer size={15} /> Print</Button></>}>
        {r && <ChallanSheet c={r} />}
      </Modal>
    </div>
  );
}
