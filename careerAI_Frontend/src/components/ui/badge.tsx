import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary/20 text-primary hover:bg-primary/30",
        secondary: "border-transparent bg-secondary/20 text-secondary hover:bg-secondary/30",
        destructive: "border-transparent bg-destructive/20 text-destructive hover:bg-destructive/30",
        outline: "border-white/15 text-foreground bg-transparent hover:bg-white/5",
        success: "border-transparent bg-success/15 text-success hover:bg-success/25",
        warning: "border-transparent bg-warning/15 text-warning hover:bg-warning/25",
        accent: "border-transparent bg-accent/15 text-accent hover:bg-accent/25",
        gold: "border-transparent bg-gold/15 text-gold hover:bg-gold/25",
        streak: "border-transparent bg-streak/15 text-streak hover:bg-streak/25",
        purple: "border-transparent bg-purple/15 text-purple hover:bg-purple/25",
        indigo: "border-transparent bg-indigo-500/15 text-indigo-400 hover:bg-indigo-500/25",
        cyan: "border-transparent bg-cyan-500/15 text-cyan-400 hover:bg-cyan-500/25",
        violet: "border-transparent bg-violet-500/15 text-violet-400 hover:bg-violet-500/25",
        // Gradient pill
        gradient: "border-0 bg-gradient-to-r from-indigo-500/20 to-violet-500/20 text-primary border border-primary/20",
        glass: "border-white/10 bg-white/5 text-foreground backdrop-blur-sm hover:bg-white/10",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
