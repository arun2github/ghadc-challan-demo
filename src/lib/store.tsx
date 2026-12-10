"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { todayStr } from "./format";
import { seed } from "./seed";
import type { AppState } from "./types";

const KEY = "ghadc_echallan_v1";

type Toast = { id: number; msg: string; kind: "ok" | "bad" | "info" };

type Ctx = {
  s: AppState;
  /** Apply a mutation to a cloned draft and persist it. */
  mutate: (fn: (d: AppState) => void) => void;
  reset: () => void;
  toast: (msg: string, kind?: Toast["kind"]) => void;
};

const AppCtx = createContext<Ctx | null>(null);

function loadState(): AppState {
  const today = todayStr();
  try {
    const j = localStorage.getItem(KEY);
    if (j) {
      const o = JSON.parse(j) as AppState;
      if (o.today === today) return o;
    }
  } catch {}
  return seed(today);
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [s, setS] = useState<AppState | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const tid = useRef(0);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate from localStorage once on mount
    setS(loadState());
  }, []);

  useEffect(() => {
    if (s) try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
  }, [s]);

  const mutate = useCallback((fn: (d: AppState) => void) => {
    setS((prev) => {
      if (!prev) return prev;
      const d = structuredClone(prev);
      fn(d);
      return d;
    });
  }, []);

  const reset = useCallback(() => setS(seed(todayStr())), []);

  const toast = useCallback((msg: string, kind: Toast["kind"] = "ok") => {
    const id = ++tid.current;
    setToasts((t) => [...t, { id, msg, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2800);
  }, []);

  if (!s)
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-sm text-slate-500" role="status">
        <span className="mr-3 h-5 w-5 animate-spin rounded-full border-2 border-navy-700 border-t-transparent motion-reduce:animate-none" />
        Loading e-Challan…
      </div>
    );

  return (
    <AppCtx.Provider value={{ s, mutate, reset, toast }}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-5 z-[60] flex flex-col items-center gap-2 px-4 print:hidden">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto rounded-lg px-4 py-2.5 text-sm font-medium text-white shadow-lg ${
              t.kind === "bad" ? "bg-red-700" : t.kind === "info" ? "bg-slate-800" : "bg-brand-800"
            }`}
          >
            {t.msg}
          </div>
        ))}
      </div>
    </AppCtx.Provider>
  );
}

export function useApp() {
  const c = useContext(AppCtx);
  if (!c) throw new Error("useApp must be used inside AppProvider");
  return c;
}
