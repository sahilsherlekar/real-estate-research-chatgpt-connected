import * as React from "react";
import { cn } from "./utils";
export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "default"|"secondary"|"ghost"|"outline"; size?: "default"|"sm"|"icon" };
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant="default", size="default", ...props }, ref) => {
  const base = "inline-flex items-center justify-center gap-2 rounded-2xl transition active:scale-[.99]";
  const variants: Record<string,string> = { default:"bg-primary text-white hover:opacity-90", secondary:"bg-muted text-black", ghost:"bg-transparent hover:bg-muted", outline:"border border-border hover:bg-muted" };
  const sizes: Record<string,string> = { default:"h-10 px-4", sm:"h-8 px-3 text-sm", icon:"h-9 w-9 p-0" };
  return <button ref={ref} className={cn(base, variants[variant], sizes[size], className)} {...props}/>;
});
Button.displayName = "Button";
