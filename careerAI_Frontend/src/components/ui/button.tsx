import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium ring-offset-background transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm hover:shadow-glow-sm",
        destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline: "border border-white/10 bg-white/5 hover:bg-white/10 hover:border-primary/40 text-foreground backdrop-blur-sm",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "hover:bg-white/8 hover:text-foreground text-muted-foreground",
        link: "text-primary underline-offset-4 hover:underline",
        accent: "bg-accent text-accent-foreground hover:bg-accent/90 shadow-sm hover:shadow-glow-cyan",
        coral: "bg-coral text-coral-foreground hover:bg-coral/90",
        hero: "bg-gradient-to-r from-primary to-secondary text-white font-semibold shadow-glow-sm hover:shadow-glow-indigo hover:opacity-95 transition-all duration-200",
        "hero-secondary": "bg-white/8 backdrop-blur-sm text-white border border-white/15 hover:bg-white/15 hover:border-white/25",
        glass: "backdrop-blur-xl text-foreground border border-white/10 hover:border-white/20 hover:bg-white/8",
        gradient: "bg-gradient-to-r from-indigo-500 via-violet-500 to-indigo-600 text-white font-semibold shadow-lg hover:shadow-glow-indigo hover:from-indigo-400 hover:via-violet-400 hover:to-indigo-500 transition-all duration-200",
        "gradient-cyan": "bg-gradient-to-r from-cyan-500 to-indigo-500 text-white font-semibold shadow-lg hover:shadow-glow-cyan hover:opacity-90 transition-all duration-200",
      },
      size: {
        default: "h-10 px-5 py-2",
        sm: "h-9 rounded-md px-4",
        lg: "h-12 rounded-xl px-8 text-base",
        xl: "h-14 rounded-xl px-10 text-lg",
        icon: "h-10 w-10",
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
