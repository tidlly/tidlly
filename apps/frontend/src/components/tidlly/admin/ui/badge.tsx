import React, { HTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from './cn';

// shadcn/ui Badge. The status tones tint their own colour, so a word is never
// told apart by colour alone (callers pair them with an icon).
export const badgeVariants = cva(
  'inline-flex h-[20px] shrink-0 items-center gap-[4px] whitespace-nowrap rounded-[5px] border px-[6px] text-[12px] font-medium leading-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-adm-primary text-adm-primary-foreground',
        secondary: 'border-transparent bg-adm-secondary text-adm-foreground',
        outline: 'border-adm-border text-adm-muted-foreground',
        success: 'border-adm-success/20 bg-adm-success/10 text-adm-success',
        warning: 'border-adm-warning/20 bg-adm-warning/10 text-adm-warning',
        destructive: 'border-adm-destructive/20 bg-adm-destructive/10 text-adm-destructive',
      },
    },
    defaultVariants: { variant: 'secondary' },
  }
);

export const Badge = ({
  className,
  variant,
  ...props
}: HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) => (
  <span className={cn(badgeVariants({ variant }), className)} {...props} />
);
