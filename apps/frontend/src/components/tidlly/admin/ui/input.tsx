'use client';

import React, { forwardRef, InputHTMLAttributes, LabelHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { cn } from './cn';

const field =
  'w-full min-w-0 rounded-[6px] border border-adm-input bg-adm-card px-[10px] text-[13px] text-adm-foreground shadow-sm outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-adm-muted-foreground focus-visible:border-adm-ring focus-visible:ring-2 focus-visible:ring-adm-ring/20 disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-adm-destructive';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, ...props }, ref) => (
    <input ref={ref} type={type} className={cn(field, 'h-[32px]', className)} {...props} />
  )
);
Input.displayName = 'Input';

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea ref={ref} className={cn(field, 'min-h-[72px] py-[8px] leading-[20px]', className)} {...props} />
  )
);
Textarea.displayName = 'Textarea';

export const Label = forwardRef<HTMLLabelElement, LabelHTMLAttributes<HTMLLabelElement>>(
  ({ className, ...props }, ref) => (
    <label ref={ref} className={cn('text-[13px] font-medium leading-[18px] text-adm-foreground', className)} {...props} />
  )
);
Label.displayName = 'Label';
