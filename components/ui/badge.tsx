import * as React from "react";
import { cn } from "./utils";
export function Badge({ className, variant="default", ...props }: React.HTMLAttributes<HTMLSpanElement> & {variant?: "default"|"secondary"|"outline"}) {
  const styles = { default:"bg-primary/10 text-primary", secondary:"bg-muted text-black", outline:"border border-border" }[variant];
  return <span className={cn("inline-flex items-center rounded-full px-2.5 py-1 text-xs", styles, className)} {...props}/>;
}
