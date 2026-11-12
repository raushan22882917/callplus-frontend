import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg text-[13px] font-medium transition-[color,background-color,border-color,box-shadow,filter,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 select-none active:scale-[0.98] [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-gradient-to-b from-[var(--btn-from)] to-[var(--btn-to)] text-white shadow-[0_0_0_1px_rgba(255,255,255,0.18)_inset,0_6px_16px_-6px_var(--btn-glow)] hover:brightness-110 hover:shadow-[0_0_0_1px_rgba(255,255,255,0.22)_inset,0_10px_22px_-8px_var(--btn-glow)]",
        destructive: "bg-red-600 text-white shadow-sm hover:bg-red-500",
        outline: "border border-stone-200 bg-card text-stone-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:bg-stone-100 hover:border-stone-300",
        secondary: "bg-stone-100 text-stone-800 hover:bg-stone-200",
        ghost: "text-stone-600 hover:bg-stone-100 hover:text-stone-900",
        link: "rounded-none font-semibold text-stone-900 underline underline-offset-4 decoration-stone-900/50 hover:decoration-stone-900",
      },
      size: {
        default: "h-9 px-4",
        sm: "h-8 px-3.5 text-xs",
        lg: "h-10 px-5",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
