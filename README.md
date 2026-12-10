# GHADC e-Challan System — Demo

Next.js 16 + Tailwind CSS v4 demo of the Garo Hills Autonomous District Council e-Challan workflow,
built from the prototype `GHADC_Challan System_Prototype_24.11.26.html`.

**No backend or database yet.** All data is dummy data kept in the browser's `localStorage`
(key `ghadc_echallan_v1`). It re-seeds automatically each new day, and **Reset demo** (top-right) restores the sample.

## Run

```bash
npm install
npm run dev        # http://localhost:3000
```

## Roles (top navigation)

| Desk | Who | What they do |
|---|---|---|
| Department | Assessing Officer | Generate 2-copy challan with QR, cancel unpaid, reprint (marked DUPLICATE), reissue lapsed, verify payment, raise refund request |
| Teller | Cash counter 1/2/3 | Scan challan, collect **cash at office only**, change calculation, close counter + day-end statement |
| Cashier | Head cashier | Receive cash & Copy 1 count per counter (differences need remarks), close day (unpaid challans lapse), bank deposit with slip upload |
| Accountant | Accounts branch | Reconcile system → cash → bank → Tally, Excel (CSV) register, Tally XML, confirm posting, pay approved refunds |
| Supervisor | Finance Officer | **Approve / reject refunds**, exceptions (cancellations, reprints, cash short, pending deposit/Tally), masters, activity log |
| Verify Challan | Anyone | Check status of a challan by number |

## Suggested demo script

1. **Department** → fill payer + amount → *Generate challan* → confirm → print preview (2 copies, QR).
2. **Teller** → type the serial (e.g. `135`) → enter cash → *Mark paid* (shows change to return).
3. **Teller** → *Close counter* on Counter 1, 2 and 3 (statement prints for each).
4. **Cashier** → *Receive cash* per counter (use “Demo: ₹100 short” on one to show a difference) → *Close day* → *Demo: fill sample deposit* → *Save deposit*.
5. **Supervisor** → approve the pending refund (or reject with reason).
6. **Accountant** → Refunds tab → *Mark refunded* → *Tally file* → *Confirm posted* (enter the voucher count shown).
7. **Supervisor** → Exceptions + Activity log show everything that happened.

## Structure

```
src/lib/        format, masters (departments, services, HoA), types, seed data, selectors, store (context + localStorage), tally/csv export
src/components/ AppShell (GHADC header/nav/footer), ui (buttons, cards, tables, modal…), ChallanSheet (printable challan)
src/app/        one page per desk + /verify
```

When the backend is ready, replace the `mutate()` calls (store in `src/lib/store.tsx`) with API calls; page components
already work against the typed `AppState` in `src/lib/types.ts`.

**Logo:** put the official seal at `public/ghadc-logo.png` and set `LOGO_SRC` in `src/components/AppShell.tsx`.
