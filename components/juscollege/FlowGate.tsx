"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

type Flow = { done: boolean; setDone: (value: boolean) => void };

const FlowContext = createContext<Flow>({ done: false, setDone: () => {} });

/** Lets the form tell the rest of the page that the registration went through. */
export function FlowProvider({ children }: { children: ReactNode }) {
  const [done, setDone] = useState(false);
  const value = useMemo(() => ({ done, setDone }), [done]);
  return <FlowContext.Provider value={value}>{children}</FlowContext.Provider>;
}

export function useFlow() {
  return useContext(FlowContext);
}

/** Everything inside disappears once the registration is sent, so only the thank-you message is left. */
export function HideWhenDone({ children }: { children: ReactNode }) {
  const { done } = useFlow();
  return done ? null : <>{children}</>;
}
