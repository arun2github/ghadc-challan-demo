"use client";

import { useState } from "react";
import { Building2, Plus, Printer, Search, Trash2 } from "lucide-react";
import { useApp } from "@/lib/store";
import { useRecord } from "@/components/RecordView";
import { DeskDashboard } from "@/components/DeskDashboard";
import { getDesk, setDesk } from "@/lib/session";
import { screenOf, setDeskView, useDeskView } from "@/lib/deskNav";
import { digits, dmy, fy, inr, nowHM, pad, words } from "@/lib/format";
import { CANCEL_REASONS, CN, DEPTS, DISTRICTS, OFF, RF_REASONS, SERVICES, curFY, fyList, svc } from "@/lib/masters";
import { closedDay, displayStatus, findChallan, lapsed, log, payable, refunded } from "@/lib/sel";
import { makeChallan } from "@/lib/seed";
import { ChallanSheet } from "@/components/ChallanSheet";
import { Badge, Button, Card, cx, Empty, Field, Input, KV, Modal, Msg, PageHeader, Seg, Select, Table, td, tdR, th, thR } from "@/components/ui";
import type { Challan } from "@/lib/types";

type Form = { dept: string; code: string; year: string; amt: string; extra: { desc: string; amt: string }[]; payer: string; mobile: string; district: string; part: string };
const blank = (dept: string): Form => ({ dept, code: SERVICES.find((s) => s.dept === dept)!.code, year: curFY(), amt: "", extra: [], payer: "", mobile: "", district: "West Garo Hills", part: "" });

export default function DepartmentPage() {
  const { s, mutate, toast } = useApp();
  const rec = useRecord();
  const screen = useDeskView("department");
  const [f, setF] = useState<Form>(() => blank(getDesk()?.dept ?? "Taxation Department"));
  const [err, setErr] = useState<Record<string, string>>({});
  const [view, setView] = useState<"today" | "lapsed" | "refund">("today");
  const [confirmNew, setConfirmNew] = useState(false);
  const [show, setShow] = useState<{ no: string; dup: boolean } | null>(null);
  const [cancelNo, setCancelNo] = useState<string | null>(null);
  const [rfNo, setRfNo] = useState<string | null>(null);
  const [vq, setVq] = useState("");
  const [vres, setVres] = useState<Challan | null | undefined>(undefined);

  const o = OFF[f.dept];
  const shut = closedDay(s, s.today);
  const list = SERVICES.filter((x) => x.dept === f.dept);
  const v = svc(f.code);
  const amt = v.rate ? String(v.rate) : f.amt;
  const total = (+amt || 0) + f.extra.reduce((a, x) => a + (+x.amt || 0), 0);
  const set = (p: Partial<Form>) => setF((x) => ({ ...x, ...p }));

  const mineToday = s.challans.filter((c) => c.dept === f.dept && c.date === s.today).reverse();
  const mineLapsed = s.challans.filter((c) => c.dept === f.dept && lapsed(s, c)).reverse();
  const nReq = s.refunds.filter((r) => r.dept === f.dept && r.state === "Requested").length;
  const rows = view === "today" ? mineToday : mineLapsed;

  function validate() {
    const e: Record<string, string> = {};
    if (!f.payer.trim()) e.payer = "Enter name of payer";
    if (!(+amt > 0)) e.amt = "Enter amount";
    if (f.mobile && !/^[6-9]\d{9}$/.test(f.mobile)) e.mobile = "Enter a valid 10-digit mobile no.";
    f.extra.forEach((x, i) => { if (!x.desc.trim() || !(+x.amt > 0)) e["x" + i] = "Enter description and amount"; });
    setErr(e);
    if (!Object.keys(e).length) setConfirmNew(true);
  }

  function create() {
    // Precompute the number so the print dialog can open straight away.
    const no = `GHADC/${fy(s.today)}/${pad(s.seq + 1, 6)}`;
    mutate((d) => {
      const c = makeChallan(d, d.today, nowHM(), f.dept, [{ code: f.code, year: f.year, amt }, ...f.extra.map((x) => ({ desc: x.desc.trim(), amt: x.amt }))], f.payer.trim(), f.mobile, f.district, f.part.trim());
      log(d, "Officer " + c.officer.id, "Generated ₹" + inr(c.amt), c.no);
    });
    setConfirmNew(false);
    setF(blank(f.dept));
    setShow({ no, dup: false });
    toast("Challan generated");
  }

  function reprint(no: string) {
    mutate((d) => {
      const c = findChallan(d, no)!;
      c.reprints++;
      log(d, "Officer " + c.officer.id, "Reprinted", no);
    });
    setShow({ no, dup: true });
  }

  function reissue(c: Challan) {
    setF({ dept: c.dept, code: c.items[0].code!, year: c.items[0].year, amt: String(c.items[0].amt), extra: c.items.slice(1).map((x) => ({ desc: x.name, amt: String(x.amt) })), payer: c.payer, mobile: c.mobile, district: c.district, part: c.part });
    setView("today");
    setDeskView("department", "new");
    toast("Details copied into a new challan", "info");
  }

  const shown = show ? findChallan(s, show.no) : undefined;

  return (
    <>
      <PageHeader
        icon={<Building2 size={22} />}
        title={screen === "dashboard" ? "Department" : screenOf("department", screen).label}
        sub={<>Assessing Officer <b className="text-slate-700">{o.id}</b> · {o.name} · {f.dept}</>}
        actions={
          <Select aria-label="Department" className="w-full sm:w-auto sm:min-w-[260px]" value={f.dept} onChange={(e) => { setF(blank(e.target.value)); setErr({}); setDesk({ role: "department", dept: e.target.value }); }}>
            {DEPTS.map((d) => <option key={d}>{d}</option>)}
          </Select>
        }
      />

      {screen === "dashboard" && <DeskDashboard role="department" dept={f.dept} />}

      {(screen === "new" || screen === "verify") && (
      <div className={cx("grid items-start gap-5", screen === "new" && "lg:grid-cols-[3fr_2fr]")}>
        {/* New challan */}
        {screen === "new" && (
        <Card title="New challan" actions={shut ? <Badge s="Closed">Day closed</Badge> : <span className="text-xs text-slate-500">Valid for payment today only</span>}>
          <div className="grid gap-x-4 gap-y-3.5 sm:grid-cols-2">
            <Field label="Service" htmlFor="svc" className="sm:col-span-2" required>
              <Select id="svc" value={f.code} onChange={(e) => set({ code: e.target.value, amt: "" })}>
                {list.map((x) => <option key={x.code} value={x.code}>{x.name}{x.rate ? ` (fixed ₹${x.rate})` : ""}</option>)}
              </Select>
            </Field>
            <Field label="Name of payer" htmlFor="payer" className="sm:col-span-2" error={err.payer} required>
              <Input id="payer" value={f.payer} onChange={(e) => set({ payer: e.target.value })} placeholder="Individual / firm name" />
            </Field>
            <Field label="Mobile no." htmlFor="mob" error={err.mobile}>
              <Input id="mob" value={f.mobile} maxLength={10} inputMode="numeric" onChange={(e) => set({ mobile: digits(e.target.value) })} placeholder="10 digits" />
            </Field>
            <Field label="District" htmlFor="dist">
              <Select id="dist" value={f.district} onChange={(e) => set({ district: e.target.value })}>
                {DISTRICTS.map((x) => <option key={x}>{x}</option>)}
              </Select>
            </Field>
            <Field label="Particulars" htmlFor="part">
              <Input id="part" value={f.part} onChange={(e) => set({ part: e.target.value })} placeholder="Enrolment / licence / plot no." />
            </Field>
            <Field label="Year" htmlFor="yr">
              <Select id="yr" value={f.year} onChange={(e) => set({ year: e.target.value })}>
                {fyList().map((y) => <option key={y}>{y}</option>)}
              </Select>
            </Field>
            <Field label="Amount (₹)" htmlFor="amt" error={err.amt} required hint={+amt ? words(+amt) : v.rate ? "Fixed rate" : undefined} className="sm:col-span-2">
              <Input id="amt" value={amt} readOnly={!!v.rate} inputMode="numeric" onChange={(e) => set({ amt: digits(e.target.value) })} className="num sm:max-w-[calc(50%-8px)]" />
            </Field>
          </div>

          {f.extra.length > 0 && (
            <div className="mt-4 space-y-2.5">
              <div className="text-[13px] font-medium text-slate-700">Additional lines</div>
              {f.extra.map((x, i) => (
                <div key={i}>
                  <div className="flex items-center gap-2">
                    <Input aria-label="Description" className="flex-[2]" placeholder="Description (e.g. Late fee)" value={x.desc} onChange={(e) => set({ extra: f.extra.map((y, j) => (j === i ? { ...y, desc: e.target.value } : y)) })} />
                    <Input aria-label="Amount" className="num flex-1" placeholder="Amount (₹)" inputMode="numeric" value={x.amt} onChange={(e) => set({ extra: f.extra.map((y, j) => (j === i ? { ...y, amt: digits(e.target.value) } : y)) })} />
                    <button type="button" aria-label="Remove line" onClick={() => set({ extra: f.extra.filter((_, j) => j !== i) })} className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-700">
                      <Trash2 size={16} />
                    </button>
                  </div>
                  {err["x" + i] && <p className="mt-1 text-xs font-medium text-red-700">{err["x" + i]}</p>}
                </div>
              ))}
            </div>
          )}

          <button type="button" onClick={() => set({ extra: [...f.extra, { desc: "", amt: "" }] })} className="mt-3 inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-dashed border-navy-200 px-3 text-[13px] font-semibold text-navy-600 hover:bg-navy-50">
            <Plus size={14} /> Add line (late fee, penalty…)
          </button>

          <div className="mt-4 flex items-baseline justify-between gap-3 rounded-md bg-navy-50 px-4 py-3">
            <span className="text-[13px] italic text-slate-600">{total ? words(total) : "—"}</span>
            <span className="num text-xl font-semibold text-navy-800">₹{inr(total)}</span>
          </div>

          <div className="mt-4 flex items-center gap-3">
            <Button size="lg" disabled={shut} onClick={validate}>Generate challan</Button>
            {shut && <span className="text-sm text-slate-500">Cashier has closed the day</span>}
          </div>
        </Card>
        )}

        {/* Verify */}
        <div className="space-y-5">
          {screen === "verify" && (
          <Card title="Verify payment" className="max-w-2xl">
            <form onSubmit={(e) => { e.preventDefault(); setVres(findChallan(s, vq) ?? null); }} className="flex gap-2">
              <Input aria-label="Challan no." className="h-11 text-base" value={vq} onChange={(e) => setVq(e.target.value)} placeholder="Scan QR or enter challan no." />
              <Button type="submit" className="h-11"><Search size={16} /> Check</Button>
            </form>
            <p className="mt-1.5 text-xs text-slate-500">Tip: the serial number alone also works, e.g. <code>125</code>.</p>
            {vres === null && <Msg kind="bad" className="mt-3">Challan not found</Msg>}
            {vres &&
              (vres.status === "Paid" ? (
                <div className="mt-3 space-y-3">
                  <Msg kind="ok"><b>PAID</b> · ₹{inr(vres.amt)} · {dmy(vres.date)} {vres.paidTime} · {CN[vres.counter!]}</Msg>
                  <KV rows={[["Challan", vres.no], ["Payer", vres.payer], ["Service", vres.items.map((x) => x.name).join(", ")], ["Particulars", vres.part || "—"], ["Txn ref.", vres.txn]]} />
                </div>
              ) : (
                <Msg kind="bad" className="mt-3"><b>{displayStatus(s, vres).toUpperCase()}</b> · {vres.no}</Msg>
              ))}
          </Card>
          )}
          {screen === "new" && (
          <Card title="Rules for this desk" bodyClass="p-5 text-[13px] leading-relaxed text-slate-600">
            <ul className="list-disc space-y-1 pl-4">
              <li>Payer pays <b>in cash at the GHADC counter</b>, Tura, on the same day.</li>
              <li>Unpaid challans <b>lapse</b> when the cashier closes the day; reissue a fresh one.</li>
              <li>Only an <b>unpaid</b> challan can be cancelled, with reason and remarks.</li>
              <li>Refunds need <b>Supervisor approval</b>; the Accountant pays them.</li>
            </ul>
          </Card>
          )}
        </div>
      </div>
      )}

      {/* Lists */}
      {(screen === "register" || screen === "refunds") && (
      <Card
        title={screen === "refunds" ? "Refund requests" : "Challan register"}
        actions={screen === "register" ? <Seg value={view === "refund" ? "today" : view} onChange={setView} items={[{ v: "today", label: "Today", count: mineToday.length }, { v: "lapsed", label: "Lapsed", count: mineLapsed.length }]} /> : nReq ? <Badge s="Pending">{nReq} with Supervisor</Badge> : undefined}
      >
        {screen === "refunds" ? (
          <RefundDesk dept={f.dept} onInitiate={setRfNo} />
        ) : (
          <Table>
            <thead>
              <tr><th className={th}>Challan no.</th><th className={th}>{view === "today" ? "Time" : "Date"}</th><th className={th}>Payer</th><th className={th}>Service</th><th className={thR}>Amount (₹)</th><th className={th}>Status</th><th className={thR}>Actions</th></tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.no} {...rec({ kind: "challan", no: c.no }, c.no)}>
                  <td className={td + " whitespace-nowrap font-medium"}>{c.no}</td>
                  <td className={td}>{view === "today" ? c.time : dmy(c.date)}</td>
                  <td className={td}>{c.payer}</td>
                  <td className={td}>{c.items[0].name}{c.items.length > 1 && <span className="text-slate-500"> +{c.items.length - 1}</span>}</td>
                  <td className={tdR}>{inr(c.amt)}</td>
                  <td className={td}><Badge s={displayStatus(s, c)} /></td>
                  <td className={td + " text-right"}>
                    <div className="inline-flex gap-1.5">
                      {view === "lapsed" ? (
                        <Button size="sm" onClick={() => reissue(c)}>Reissue</Button>
                      ) : (
                        <>
                          <Button size="sm" variant="outline" onClick={() => reprint(c.no)}><Printer size={13} /> Reprint</Button>
                          {payable(s, c) && <Button size="sm" variant="danger" onClick={() => setCancelNo(c.no)}>Cancel</Button>}
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {!rows.length && <Empty cols={7}>{view === "today" ? "No challans generated today" : "No lapsed challans"}</Empty>}
            </tbody>
          </Table>
        )}
      </Card>
      )}

      {/* Confirm with payer */}
      <Modal
        open={confirmNew}
        onClose={() => setConfirmNew(false)}
        title="Confirm with payer"
        footer={<><Button variant="outline" onClick={() => setConfirmNew(false)}>Edit</Button><Button data-autofocus onClick={create}><Printer size={15} /> Generate &amp; print</Button></>}
      >
        <KV rows={[["Payer", <b key="p">{f.payer}</b>], ["Mobile", f.mobile || "—"], ["District", f.district], ["Particulars", f.part || "—"], ["Year", f.year]]} />
        <Table className="mt-4">
          <thead><tr><th className={th}>Description</th><th className={thR}>Amount (₹)</th></tr></thead>
          <tbody>
            <tr><td className={td}>{v.name}</td><td className={tdR}>{inr(amt)}</td></tr>
            {f.extra.map((x, i) => <tr key={i}><td className={td}>{x.desc}</td><td className={tdR}>{inr(x.amt)}</td></tr>)}
            <tr className="bg-slate-50 font-semibold"><td className={td}>Total</td><td className={tdR}>{inr(total)}</td></tr>
          </tbody>
        </Table>
        <p className="mt-2 text-[13px] italic text-slate-600">{words(total)}</p>
      </Modal>

      {/* Challan print */}
      <Modal open={!!shown} onClose={() => setShow(null)} wide title={shown?.no} footer={<><Button variant="outline" onClick={() => setShow(null)}>Close</Button><Button onClick={() => window.print()}><Printer size={15} /> Print</Button></>}>
        {shown && <ChallanSheet c={shown} dup={show?.dup} />}
      </Modal>

      <CancelModal no={cancelNo} onClose={() => setCancelNo(null)} />
      <RefundModal key={rfNo ?? "none"} no={rfNo} onClose={() => setRfNo(null)} />
    </>
  );
}

/* ---------------- Cancel ---------------- */
function CancelModal({ no, onClose }: { no: string | null; onClose: () => void }) {
  const { s, mutate, toast } = useApp();
  const [reason, setReason] = useState(CANCEL_REASONS[0]);
  const [rm, setRm] = useState("");
  const [e, setE] = useState("");
  const close = () => { setRm(""); setE(""); onClose(); };
  function go() {
    if (!rm.trim()) return setE("Enter remarks");
    const c = findChallan(s, no!)!;
    if (!payable(s, c)) { close(); return toast("Already paid or lapsed", "bad"); }
    mutate((d) => {
      const x = findChallan(d, no!)!;
      x.status = "Cancelled";
      x.cancel = { reason, rm: rm.trim(), at: nowHM(), by: OFF[x.dept] };
      log(d, "Officer " + OFF[x.dept].id, "Cancelled – " + reason, x.no);
    });
    close();
    toast("Challan cancelled");
  }
  return (
    <Modal open={!!no} onClose={close} title={`Cancel ${no}`} footer={<><Button variant="outline" onClick={close}>Back</Button><Button variant="danger" onClick={go}>Cancel challan</Button></>}>
      <p className="mb-4 text-sm text-slate-500">Only an unpaid challan can be cancelled. Cancelled challans stay in the register and are reported to the Supervisor.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Reason" htmlFor="cr"><Select id="cr" value={reason} onChange={(ev) => setReason(ev.target.value)}>{CANCEL_REASONS.map((r) => <option key={r}>{r}</option>)}</Select></Field>
        <Field label="Remarks" htmlFor="cm" required error={e}><Input id="cm" value={rm} onChange={(ev) => setRm(ev.target.value)} /></Field>
      </div>
    </Modal>
  );
}

/* ---------------- Refund desk ---------------- */
function RefundDesk({ dept, onInitiate }: { dept: string; onInitiate: (no: string) => void }) {
  const { s } = useApp();
  const rec = useRecord();
  const [q, setQ] = useState("");
  const [qq, setQq] = useState("");
  const mine = s.refunds.filter((r) => r.dept === dept).slice().reverse();
  const ql = qq.toLowerCase();
  const res = ql ? s.challans.filter((c) => c.dept === dept && c.status === "Paid" && (c.no.toLowerCase().includes(ql) || c.payer.toLowerCase().includes(ql) || c.mobile.includes(ql))).reverse() : [];
  return (
    <div className="space-y-5">
      <form onSubmit={(e) => { e.preventDefault(); setQq(q.trim()); }} className="flex max-w-2xl gap-2">
        <Input aria-label="Search paid challans" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search paid challan by no., payer name or mobile no." />
        <Button type="submit"><Search size={15} /> Search</Button>
      </form>
      {qq &&
        (res.length ? (
          <Table>
            <thead><tr><th className={th}>Challan no.</th><th className={th}>Paid on</th><th className={th}>Payer</th><th className={th}>Mobile</th><th className={thR}>Paid (₹)</th><th className={thR}>Refunded (₹)</th><th className={thR}>Action</th></tr></thead>
            <tbody>
              {res.map((c) => {
                const r = refunded(s, c.no);
                return (
                  <tr key={c.no} {...rec({ kind: "challan", no: c.no }, c.no)}>
                    <td className={td + " whitespace-nowrap font-medium"}>{c.no}</td><td className={td}>{dmy(c.date)}</td><td className={td}>{c.payer}</td><td className={td}>{c.mobile}</td>
                    <td className={tdR}>{inr(c.amt)}</td><td className={tdR}>{r ? inr(r) : "—"}</td>
                    <td className={td + " text-right"}>{r < c.amt ? <Button size="sm" onClick={() => onInitiate(c.no)}>Initiate refund</Button> : <span className="text-xs text-slate-500">Fully refunded</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        ) : (
          <Msg>No paid challan found for “{qq}” in this department.</Msg>
        ))}

      <div>
        <h3 className="mb-2 text-sm font-semibold text-navy-800">Refund requests from this department</h3>
        <Table>
          <thead><tr><th className={th}>Refund no.</th><th className={th}>Challan no.</th><th className={th}>Payer</th><th className={thR}>Amount (₹)</th><th className={th}>Reason</th><th className={th}>Status</th><th className={th}>Remarks</th></tr></thead>
          <tbody>
            {mine.map((r) => (
              <tr key={r.id} {...rec({ kind: "refund", id: r.id }, r.id)}>
                <td className={td + " whitespace-nowrap font-medium"}>{r.id}</td><td className={td + " whitespace-nowrap"}>{r.no}</td><td className={td}>{r.payer}</td>
                <td className={tdR}>{inr(r.amt)}</td><td className={td}>{r.reason}</td><td className={td}><Badge s={r.state} /></td>
                <td className={td + " text-[13px] text-slate-600"}>{r.state === "Refunded" ? `${r.mode} · ${r.ref}` : r.decRm || "Awaiting Supervisor"}</td>
              </tr>
            ))}
            {!mine.length && <Empty cols={7}>No refund requests</Empty>}
          </tbody>
        </Table>
      </div>
    </div>
  );
}

function RefundModal({ no, onClose }: { no: string | null; onClose: () => void }) {
  const { s, mutate, toast } = useApp();
  const c = no ? findChallan(s, no) : undefined;
  const max = c ? c.amt - refunded(s, c.no) : 0;
  const [a, setA] = useState("");
  const [reason, setReason] = useState(RF_REASONS[0]);
  const [rm, setRm] = useState("");
  const [e, setE] = useState("");
  function go() {
    const amt = +(a || max);
    if (!(amt > 0) || amt > max) return setE(`Amount must be between ₹1 and ₹${inr(max)}`);
    if (!rm.trim()) return setE("Enter justification");
    mutate((d) => {
      d.rfseq++;
      const id = "RF/" + fy(d.today) + "/" + pad(d.rfseq, 4);
      d.refunds.push({ id, no: c!.no, dept: c!.dept, payer: c!.payer, amt, reason, rm: rm.trim(), by: c!.officer.id, at: d.today + " " + nowHM(), state: "Requested" });
      log(d, "Officer " + c!.officer.id, "Refund requested ₹" + inr(amt), id);
    });
    onClose();
    toast("Refund sent to Supervisor for approval");
  }
  return (
    <Modal open={!!c} onClose={onClose} title={`Refund · ${no}`} footer={<><Button variant="outline" onClick={onClose}>Back</Button><Button onClick={go}>Send for approval</Button></>}>
      {c && <KV rows={[["Payer", c.payer], ["Paid", `₹${inr(c.amt)} on ${dmy(c.date)}`], ["Refundable", <b key="m">₹{inr(max)}</b>]]} />}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Field label="Refund amount (₹)" htmlFor="ra" hint="Leave blank for full refundable amount"><Input id="ra" className="num" inputMode="numeric" value={a} placeholder={String(max)} onChange={(ev) => setA(digits(ev.target.value))} /></Field>
        <Field label="Reason" htmlFor="rr"><Select id="rr" value={reason} onChange={(ev) => setReason(ev.target.value)}>{RF_REASONS.map((r) => <option key={r}>{r}</option>)}</Select></Field>
        <Field label="Justification" htmlFor="rj" className="sm:col-span-2" required><Input id="rj" value={rm} onChange={(ev) => setRm(ev.target.value)} placeholder="Explain why the refund is due" /></Field>
      </div>
      {e && <Msg kind="bad" className="mt-3">{e}</Msg>}
    </Modal>
  );
}
