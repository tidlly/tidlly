import React, { HTMLAttributes } from 'react';
import { cn } from './cn';

// shadcn/ui Card.
export const Card = ({ className, ...props }: HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('rounded-[10px] border border-adm-border bg-adm-card text-adm-foreground shadow-sm', className)} {...props} />
);

export const CardHeader = ({ className, ...props }: HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('flex items-start justify-between gap-[12px] px-[16px] pt-[14px]', className)} {...props} />
);

export const CardTitle = ({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) => (
  <h3 className={cn('m-0 text-[14px] font-semibold leading-[20px]', className)} {...props} />
);

export const CardDescription = ({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) => (
  <p className={cn('m-0 mt-[2px] text-[13px] leading-[18px] text-adm-muted-foreground', className)} {...props} />
);

export const CardContent = ({ className, ...props }: HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('px-[16px] py-[14px]', className)} {...props} />
);

export const CardFooter = ({ className, ...props }: HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('flex items-center gap-[8px] border-t border-adm-border px-[16px] py-[10px]', className)} {...props} />
);
