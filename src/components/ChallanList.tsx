"use client";

import { useState } from "react";
import { useApp } from "@/lib/store";
import { dmy, inr } from "@/lib/format";
import { CN, DEPTS } from "@/lib/masters";
import { displayStatus, svcSum } from "@/lib/sel";
import type { Challan } from "@/lib/types";
import { useRecord } from "./RecordView";
import { Badge, Button, Card, Empty, Input, Select, Table, td, tdR, tfoot, th, thR } from "./ui";

const STATUSES = ["Paid", "Not paid", "Lapsed", "Cancelled"];

/**
 * Every challan in `base`, newest first. A date picker narrows it to one day (default: all dates),
 * plus status / department filters. Tapping a row opens its details.
 */
export function ChallanList({
  base,
  title = "All challans",
  showDept = true,
  actions,
}: {
  base: Challan[];
  title?: React.ReactNode;
  showDept?: boolean;
  actions?: (c: Challan) => React.ReactNode;
}) {
  const { s } = useApp();
  const open = useRecord();
  const [date, setDate] = useState("");
  const [st, setSt] = useState("All");
  const [dept, setDept] = useState("All");

  const dates = base.map((c) => c.date).sort();
  const rows = base
    .filter((c) => (!date || c.date === date) && (st === "All" || displayStatus(s, c) === st) && (dept === "All" || c.dept === dept))
    .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  const total = rows.filter((c) => c.status !== "Cancelled").reduce((a, c) => a + c.amt, 0);
  const cols = 7 + (showDept ? 1 : 0) + (actions ? 1 : 0);

  return (
    <Card
      title={title}
      actions={
        <>
          <div className="flex items-center gap-1.5">
            <Input type="date" aria-label="Filter by date" className="w-auto min-w-[150px]" value={date} min={dates[0]} max={dates[dates.length - 1]} onChange={(e) => setDate(e.target.value)} />
            {date && <Button size="sm" variant="outline" onClick={() => setDate("")}>All dates</Button>}
          </div>
          <Select aria-label="Status filter" className="w-auto min-w-[130px]" value={st} onChange={(e) => setSt(e.target.value)}>
            <option value="All">All status</option>
            {STATUSES.map((x) => <option key={x}>{x}</option>)}
          </Select>
          {showDept && (
            <Select aria-label="Department filter" className="w-auto min-w-[190px]" value={dept} onChange={(e) => setDept(e.target.value)}>
              <option value="All">All departments</option>
              {DEPTS.map((x) => <option key={x}>{x}</option>)}
            </Select>
          )}
        </>
      }
    >
      <Table>
        <thead>
          <tr>
            <th className={th}>Challan no.</th><th className={th}>Date</th>{showDept && <th className={th}>Department</th>}<th className={th}>Payer</th><th className={th}>Service</th>
            <th className={thR}>Amount (₹)</th><th className={th}>Status</th><th className={th}>Paid at</th>{actions && <th className={thR}>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((c) => (
            <tr key={c.no} {...open({ kind: "challan", no: c.no }, c.no)}>
              <td className={td + " whitespace-nowrap font-medium"}>{c.no}</td>
              <td className={td + " whitespace-nowrap"}>{dmy(c.date)}<div className="text-xs text-slate-500">{c.time}</div></td>
              {showDept && <td className={td}>{c.dept}</td>}
              <td className={td}>{c.payer}</td>
              <td className={td}>{svcSum(c)}</td>
              <td className={tdR}>{inr(c.amt)}</td>
              <td className={td}><Badge s={displayStatus(s, c)} /></td>
              <td className={td + " whitespace-nowrap"}>{c.status === "Paid" ? <>{CN[c.counter!]}<div className="text-xs text-slate-500">{c.paidTime}</div></> : "—"}</td>
              {actions && <td className={td + " text-right"}>{actions(c)}</td>}
            </tr>
          ))}
          {!rows.length && <Empty cols={cols}>No challans{date ? ` on ${dmy(date)}` : ""}</Empty>}
        </tbody>
        <tfoot className={tfoot}>
          <tr>
            <td className={td} colSpan={showDept ? 5 : 4}>{rows.length} challans · {date ? dmy(date) : "all dates"}</td>
            <td className={tdR}>{inr(total)}</td>
            <td className={td} colSpan={2 + (actions ? 1 : 0)}></td>
          </tr>
        </tfoot>
      </Table>
    </Card>
  );
}
