import { Slot } from "./slot";
import { cn } from "@/lib/utils";
import type { ButtonHTMLAttributes } from "react";

const variants = {
  primary: "bg-blue text-white hover:bg-blue-600 shadow-[0_1px_0_rgb(255_255_255/0.15)_inset,0_1px_2px_rgb(11_21_38/0.12)]",
  navy: "bg-navy text-white hover:bg-slate-deep",
  secondary: "bg-white text-navy border border-silver hover:border-[#c8d4e3] hover:bg-cloud",
  ghost: "text-slate-deep hover:bg-silver-soft",
  danger: "bg-white text-red-ink border border-silver hover:bg-red-50",
  link: "text-blue underline-offset-4 hover:underline px-0 h-auto",
} as const;

const sizes = {
  sm: "h-9 px-3 text-sm rounded-md gap-1.5",
  md: "h-11 px-4 text-[15px] rounded-md gap-2",
  lg: "h-12 px-5 text-base rounded-lg gap-2",
  xl: "h-14 px-6 text-base rounded-lg gap-2",
} as const;

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  asChild?: boolean;
}

export function buttonClass({ variant = "primary", size = "md", className }: { variant?: keyof typeof variants; size?: keyof typeof sizes; className?: string } = {}) {
  return cn(
    "inline-flex items-center justify-center font-medium whitespace-nowrap select-none transition-[background-color,border-color,color,box-shadow,transform] duration-150 active:translate-y-px disabled:pointer-events-none disabled:opacity-50",
    variants[variant],
    variant === "link" ? "" : sizes[size],
    className,
  );
}

export function Button({ variant, size, className, asChild, type = "button", ...props }: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  return <Comp type={asChild ? undefined : type} className={buttonClass({ variant, size, className })} {...props} />;
}
