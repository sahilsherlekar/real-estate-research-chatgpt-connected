"use client";
import * as React from "react";
import { cn } from "./utils";
type TabsCtx = { value: string; setValue: (v: string)=>void };
const Ctx = React.createContext<TabsCtx | null>(null);
export function Tabs({ defaultValue, children, className }: { defaultValue: string; children: React.ReactNode; className?: string }) {
  const [value, setValue] = React.useState(defaultValue);
  return <div className={className}><Ctx.Provider value={{value,setValue}}>{children}</Ctx.Provider></div>;
}
export function TabsList({ children }: { children: React.ReactNode }) { return <div className="inline-flex items-center gap-2 rounded-2xl border p-1">{children}</div>; }
export function TabsTrigger({ value, children }: { value: string; children: React.ReactNode }) {
  const ctx = React.useContext(Ctx)!; const active = ctx.value === value;
  return <button onClick={()=>ctx.setValue(value)} className={cn("px-3 py-1.5 rounded-xl text-sm", active ? "bg-primary text-white":"text-black hover:bg-muted")}>{children}</button>;
}
export function TabsContent({ value, children, className }: { value: string; children: React.ReactNode; className?: string }) {
  const ctx = React.useContext(Ctx)!; if (ctx.value !== value) return null; return <div className={cn("mt-4", className)}>{children}</div>;
}
