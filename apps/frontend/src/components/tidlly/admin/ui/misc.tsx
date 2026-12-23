import React, { HTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from './cn';

// shadcn/ui Skeleton, Separator and Alert.
export const Skeleton = ({ className, ...props }: HTMLAttributes<HTMLDivElement>) => (
  <div aria-hidden="true" className={cn('animate-pulse rounded-[5px] bg-adm-muted motion-reduce:animate-none', className)} {...props} />
);

export const Separator = ({
  className,
  orientation = 'horizontal',
  ...props
}: HTMLAttributes<HTMLDivElement> & { orientation?: 'horizontal' | 'vertical' }) => (
  <div
    role="none"
    className={cn('shrink-0 bg-adm-border', orientation === 'horizontal' ? 'h-px w-full' : 'h-full w-px', className)}
    {...props}
  />
);

export const alertVariants = cva(
  'flex items-start gap-[10px] rounded-[8px] border px-[12px] py-[10px] text-[13px] leading-[18px] [&>svg]:mt-[1px] [&>svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'border-adm-border bg-adm-card text-adm-foreground [&>svg]:text-adm-muted-foreground',
        warning: 'border-adm-warning/30 bg-adm-warning/5 text-adm-foreground [&>svg]:text-adm-warning',
        destructive: 'border-adm-destructive/30 bg-adm-destructive/5 text-adm-foreground [&>svg]:text-adm-destructive',
        success: 'border-adm-success/30 bg-adm-success/5 text-adm-foreground [&>svg]:text-adm-success',
      },
    },
    defaultVariants: { variant: 'default' },
  }
);

export const Alert = ({
  className,
  variant,
  ...props
}: HTMLAttributes<HTMLDivElement> & VariantProps<typeof alertVariants>) => (
  <div className={cn(alertVariants({ variant }), className)} {...props} />
);

export const AlertTitle = ({ className, ...props }: HTMLAttributes<HTMLSpanElement>) => (
  <span className={cn('font-medium', className)} {...props} />
);

export const AlertDescription = ({ className, ...props }: HTMLAttributes<HTMLSpanElement>) => (
  <span className={cn('text-adm-muted-foreground', className)} {...props} />
);
