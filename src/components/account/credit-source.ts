import { createContext, useContext, useEffect, useState } from "react";
import type { Credit } from "./credit";

export type CreditSource = () => Promise<Credit | null>;

export const CreditSourceContext = createContext<CreditSource>(async () => null);

export function useCredit(open: boolean): Credit | null {
  const source = useContext(CreditSourceContext);
  const [credit, setCredit] = useState<Credit | null>(null);
  useEffect(() => {
    if (!open) return;
    let live = true;
    void source().then((next) => {
      if (live) setCredit(next);
    });
    return () => {
      live = false;
    };
  }, [open, source]);
  return credit;
}
