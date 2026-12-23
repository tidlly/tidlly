'use client';

import React, { ButtonHTMLAttributes, forwardRef } from 'react';
import { Slot } from 'radix-ui';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from './cn';

// shadcn/ui Button with the console's colour roles. Press feedback is the
// kit's 0.97 scale on the press spring curve (--tdw-ease-press).
export const buttonVariants = cva(
  'inline-flex shrink-0 items-center justify-center gap-[6px] whitespace-nowrap rounded-[6px] text-[13px] font-medium outline-none transition-[background-color,color,border-color,box-shadow,transform] duration-150 focus-visible:ring-2 focus-visible:ring-adm-ring/40 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.97] motion-reduce:active:scale-100 [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'bg-adm-primary text-adm-primary-foreground shadow-sm hover:bg-adm-primary/90',
        secondary: 'bg-adm-secondary text-adm-foreground hover:bg-adm-secondary/70',
        outline: 'border border-adm-border bg-adm-card text-adm-foreground shadow-sm hover:bg-adm-accent',
        ghost: 'text-adm-foreground hover:bg-adm-accent',
        destructive: 'bg-adm-destructive text-white shadow-sm hover:bg-adm-destructive/90',
        link: 'text-adm-foreground underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-[32px] px-[12px]',
        sm: 'h-[28px] px-[10px] text-[12px]',
        lg: 'h-[36px] px-[16px]',
        icon: 'size-[32px]',
        'icon-sm': 'size-[28px]',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  }
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild, type, ...props }, ref) => {
    const Comp = asChild ? Slot.Root : 'button';
    return (
      <Comp
        ref={ref}
        type={asChild ? undefined : type || 'button'}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';
