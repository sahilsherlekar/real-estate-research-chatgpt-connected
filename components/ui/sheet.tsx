"use client";
import * as React from "react";
import { cn } from "./utils";
export function Sheet({ open, onOpenChange, children }: { open: boolean; onOpenChange?: (open:boolean)=>void; children: React.ReactNode }) {
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onOpenChange?.(false); };
    if (open) document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);
  return <div data-open={open}>{children}</div>;
}
export function SheetContent({ className, children }: { className?: string; children: React.ReactNode }) {
  return (<div className={cn("fixed inset-0 z-50", className)}>
    <div className="absolute inset-0 bg-black/40" />
    <div className="absolute right-0 top-0 h-full w-full sm:max-w-4xl bg-white shadow-xl overflow-y-auto">{children}</div>
  </div>);
}
export function SheetHeader({ children }: { children: React.ReactNode }) { return <div className="p-4 border-b">{children}</div>; }
export function SheetTitle({ children, className }: { children: React.ReactNode; className?: string }) { return <div className={cn("text-lg font-semibold", className)}>{children}</div>; }
