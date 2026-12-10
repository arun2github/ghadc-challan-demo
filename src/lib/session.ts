"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { RoleKey } from "./masters";

/** The desk the user picked on the entry screen (demo sign-in). Kept in localStorage so it survives reloads. */
export type Desk = { role: RoleKey; dept?: string; counter?: string };

const KEY = "ghadc_desk";
const subs = new Set<() => void>();

function raw(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function getDesk(): Desk | null {
  try {
    return JSON.parse(raw() || "null") as Desk | null;
  } catch {
    return null;
  }
}

export function setDesk(d: Desk | null) {
  try {
    if (d) localStorage.setItem(KEY, JSON.stringify(d));
    else localStorage.removeItem(KEY);
  } catch {}
  subs.forEach((f) => f());
}

const subscribe = (f: () => void) => {
  subs.add(f);
  window.addEventListener("storage", f);
  return () => {
    subs.delete(f);
    window.removeEventListener("storage", f);
  };
};

/** Current desk, or null when nobody has picked one yet. */
export function useDesk(): Desk | null {
  const r = useSyncExternalStore(subscribe, raw, () => null);
  return useMemo(() => {
    try {
      return JSON.parse(r || "null") as Desk | null;
    } catch {
      return null;
    }
  }, [r]);
}
