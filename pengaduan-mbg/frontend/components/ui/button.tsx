import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const button = cva(
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-[15px] font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        primary: "bg-daun text-white hover:bg-daun-ink",
        soft: "bg-daun-soft text-daun-ink hover:bg-[#cbe8d7]",
        outline: "border border-line bg-surface text-ink hover:bg-bg",
        danger: "bg-sambal text-white hover:bg-sambal-ink",
        ghost: "text-muted hover:bg-daun-soft hover:text-daun-ink",
      },
      size: { md: "", sm: "min-h-9 px-3 text-sm", block: "w-full" },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export function Button({ className, variant, size, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof button>) {
  return <button className={cn(button({ variant, size }), className)} {...p} />;
}
export const tombolClass = (v: VariantProps<typeof button>["variant"] = "primary", s: VariantProps<typeof button>["size"] = "md") => button({ variant: v, size: s });
